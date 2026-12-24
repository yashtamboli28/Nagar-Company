import crypto from 'crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  dispatchEnquiryNotification,
  dispatchNewOrderNotifications,
  dispatchOrderStatusNotification,
} from './notifications.ts';
import {
  type AuthenticatedRequest,
  createSession,
  extractBearerToken,
  hashPassword,
  requireAdmin,
  requireAuth,
  revokeSession,
  safeImageUrl,
  sanitizeText,
  timingSafeStringEqual,
  verifyPassword,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from './security.ts';
import { db } from './store.ts';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '../src/shared/types.ts';

export const apiRouter = Router();

const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default('')
    .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address'),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/, 'Enter a valid 10-digit mobile number'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(120),
});

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(160).optional(),
    email: z.string().trim().min(1).max(160).optional(),
    password: z.string().min(1),
  })
  .refine((d) => Boolean(d.identifier || d.email), {
    message: 'Enter your mobile number or email address.',
  });

const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/).optional(),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .refine((v) => v === undefined || v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address'),
});

const passwordChangeSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(120),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Delivery Address'),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/),
  address_line: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a valid 6-digit PIN code'),
  landmark: z.string().trim().max(160).optional().default(''),
  is_default: z.boolean().optional().default(false),
});

const orderCreateSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(500),
      })
    )
    .min(1),
  shipping_address: z.object({
    full_name: z.string().trim().min(2).max(120),
    phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/),
    email: z
      .string()
      .trim()
      .max(160)
      .optional()
      .default('')
      .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address'),
    address_line: z.string().trim().min(5).max(300),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    pincode: z.string().trim().regex(/^[0-9]{6}$/),
    landmark: z.string().trim().max(160).optional(),
  }),
  payment_method: z.enum(['razorpay', 'cod', 'bank_transfer']),
  utr_reference: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(400).optional(),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,16}$/),
  company: z.string().trim().max(120).optional(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(500),
  image_url: z.string().trim().max(500).optional().default('/assets/brand/rim-truck.png'),
  sort_order: z.number().int().min(1).max(999).default(10),
  is_active: z.boolean().default(true),
});

const productSchema = z.object({
  name: z.string().trim().min(3).max(160),
  sku: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10).max(2000),
  category_id: z.string().trim().min(1),
  price: z.number().positive().max(1000000),
  stock_quantity: z.number().int().min(0).max(100000),
  low_stock_threshold: z.number().int().min(0).max(10000).default(6),
  material: z.string().trim().min(2).max(120),
  finish: z.string().trim().min(2).max(120),
  rim_diameter: z.string().trim().min(1).max(40),
  rim_width: z.string().trim().min(1).max(40),
  bolt_pattern: z.string().trim().max(80).default(''),
  offset: z.string().trim().max(60).default(''),
  centre_bore: z.string().trim().max(60).default(''),
  load_capacity: z.string().trim().max(60).default(''),
  weight_kg: z.string().trim().max(40).default(''),
  vehicle_application: z.string().trim().min(2).max(140),
  compatibility: z.string().trim().max(400).default(''),
  specifications: z.record(z.string(), z.string()).default({}),
  image_url: z.string().trim().max(500).optional().default('/assets/brand/rim-truck.png'),
  gallery_urls: z.array(z.string().trim().max(500)).optional(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

// ================= PUBLIC CONFIG =================
apiRouter.get('/config/public', (_req: Request, res: Response) => {
  res.json(db.getPublicSettings());
});

// ================= AUTHENTICATION =================
apiRouter.post('/auth/register', (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }
  const existingPhone = db.findProfileByPhone(parsed.data.phone);
  if (existingPhone) {
    res.status(409).json({ error: 'An account with this mobile number already exists.' });
    return;
  }
  const cleanEmail = (parsed.data.email || '').trim().toLowerCase();
  if (cleanEmail && db.findProfileByEmail(cleanEmail)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }
  const profile = db.createCustomer({
    full_name: sanitizeText(parsed.data.full_name),
    email: cleanEmail,
    phone: sanitizeText(parsed.data.phone),
    password_hash: hashPassword(parsed.data.password),
  });
  const session = createSession({
    userId: profile.id,
    email: profile.email || profile.phone,
    role: 'customer',
    fullName: profile.full_name,
  });
  res.status(201).json({ token: session.token, user: profile });
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your mobile number or email and password.' });
    return;
  }
  const identifier = (parsed.data.identifier || parsed.data.email || '').trim();
  const found = db.findProfileByIdentifier(identifier);
  if (!found || !verifyPassword(parsed.data.password, found.password_hash)) {
    res.status(401).json({ error: 'Invalid mobile number/email or password.' });
    return;
  }
  const session = createSession({
    userId: found.id,
    email: found.email || found.phone,
    role: 'customer',
    fullName: found.full_name,
  });
  const { password_hash: _pw, ...user } = found;
  res.json({ token: session.token, user });
});

apiRouter.post('/auth/forgot-password', (req: Request, res: Response) => {
  const parsed = z
    .object({
      identifier: z.string().trim().min(3).max(160).optional(),
      email: z.string().trim().min(3).max(160).optional(),
    })
    .refine((d) => Boolean(d.identifier || d.email))
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter your registered mobile number or email address.' });
    return;
  }
  // Neutral confirmation to prevent account enumeration
  res.json({
    message:
      'If an account matches that mobile number or email, please check your email or contact NAGAR & COMPANY support (+91 8302666504) for password reset assistance.',
  });
});

apiRouter.post('/auth/logout', (req: Request, res: Response) => {
  revokeSession(extractBearerToken(req));
  res.json({ ok: true });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const session = req.session!;
  if (session.role === 'admin') {
    res.json({
      user: {
        id: session.userId,
        full_name: session.fullName,
        email: session.email,
        phone: db.getSettings().phone,
        role: 'admin',
        email_verified: true,
      },
    });
    return;
  }
  const profile = db.findProfileById(session.userId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ user: profile });
});

// ================= CATALOG (PUBLIC) =================
apiRouter.get('/categories', (_req: Request, res: Response) => {
  res.json({ categories: db.listCategories(false) });
});

apiRouter.get('/products', (req: Request, res: Response) => {
  const q = req.query;
  const products = db.listProducts({
    includeInactive: false,
    category: typeof q.category === 'string' ? q.category : undefined,
    search: typeof q.search === 'string' ? q.search : undefined,
    vehicle_application: typeof q.vehicle_application === 'string' ? q.vehicle_application : undefined,
    rim_diameter: typeof q.rim_diameter === 'string' ? q.rim_diameter : undefined,
    rim_width: typeof q.rim_width === 'string' ? q.rim_width : undefined,
    material: typeof q.material === 'string' ? q.material : undefined,
    finish: typeof q.finish === 'string' ? q.finish : undefined,
    min_price: typeof q.min_price === 'string' && q.min_price !== '' ? Number(q.min_price) : undefined,
    max_price: typeof q.max_price === 'string' && q.max_price !== '' ? Number(q.max_price) : undefined,
    in_stock: q.in_stock === 'true',
    featured: q.featured === 'true',
    sort: typeof q.sort === 'string' ? q.sort : undefined,
  });
  res.json({ products });
});

apiRouter.get('/products/:id', (req: Request, res: Response) => {
  const prod = db.getProductByIdOrSlug(String(req.params.id), false);
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const related = db
    .listProducts({ category: prod.category_id, includeInactive: false })
    .filter((p) => p.id !== prod.id)
    .slice(0, 3);
  res.json({ product: prod, related });
});

// ================= CUSTOMER PROFILE & ADDRESSES =================
apiRouter.get('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const profile = db.findProfileById(req.session!.userId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ profile });
});

apiRouter.patch('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }
  const userId = req.session!.userId;
  if (parsed.data.phone) {
    const existingPhone = db.findProfileByPhone(parsed.data.phone);
    if (existingPhone && existingPhone.id !== userId) {
      res.status(409).json({ error: 'Another account is already using this mobile number.' });
      return;
    }
  }
  if (parsed.data.email !== undefined && parsed.data.email.trim() !== '') {
    const existingEmail = db.findProfileByEmail(parsed.data.email);
    if (existingEmail && existingEmail.id !== userId) {
      res.status(409).json({ error: 'Another account is already using this email address.' });
      return;
    }
  }
  const updated = db.updateProfile(userId, {
    full_name: parsed.data.full_name ? sanitizeText(parsed.data.full_name) : undefined,
    phone: parsed.data.phone ? sanitizeText(parsed.data.phone) : undefined,
    email: parsed.data.email !== undefined ? parsed.data.email.trim().toLowerCase() : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ profile: updated });
});

apiRouter.post('/profile/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = passwordChangeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
    return;
  }
  const currentHash = db.getCustomerPasswordHash(req.session!.userId);
  if (!currentHash || !verifyPassword(parsed.data.current_password, currentHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.updateCustomerPassword(req.session!.userId, hashPassword(parsed.data.new_password));
  res.json({ message: 'Password updated successfully.' });
});

apiRouter.get('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ addresses: db.listAddresses(req.session!.userId) });
});

apiRouter.post('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address data.' });
    return;
  }
  const addr = db.addAddress(req.session!.userId, {
    label: sanitizeText(parsed.data.label),
    full_name: sanitizeText(parsed.data.full_name),
    phone: sanitizeText(parsed.data.phone),
    address_line: sanitizeText(parsed.data.address_line),
    city: sanitizeText(parsed.data.city),
    state: sanitizeText(parsed.data.state),
    pincode: parsed.data.pincode,
    landmark: sanitizeText(parsed.data.landmark || ''),
    is_default: parsed.data.is_default,
  });
  res.status(201).json({ address: addr });
});

apiRouter.delete('/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const ok = db.deleteAddress(req.session!.userId, String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= CART =================
apiRouter.get('/cart', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json(db.getCart(req.session!.userId));
});

apiRouter.post('/cart/items', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({ product_id: z.string().min(1), quantity: z.number().int().min(1).max(200) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart item payload.' });
    return;
  }
  try {
    db.upsertCartItem(req.session!.userId, parsed.data.product_id, parsed.data.quantity);
    res.status(201).json(db.getCart(req.session!.userId));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add item.' });
  }
});

apiRouter.patch('/cart/items/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z.object({ quantity: z.number().int().min(0).max(200) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quantity.' });
    return;
  }
  try {
    db.updateCartItemQuantity(req.session!.userId, String(req.params.id), parsed.data.quantity);
    res.json(db.getCart(req.session!.userId));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update cart.' });
  }
});

apiRouter.delete('/cart/items/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  db.removeCartItem(req.session!.userId, String(req.params.id));
  res.json(db.getCart(req.session!.userId));
});

// ================= ORDERS =================
apiRouter.post('/orders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
    return;
  }
  try {
    const order = db.createOrder({
      user_id: req.session!.userId,
      items: parsed.data.items,
      shipping_address: {
        full_name: sanitizeText(parsed.data.shipping_address.full_name),
        phone: sanitizeText(parsed.data.shipping_address.phone),
        email: parsed.data.shipping_address.email,
        address_line: sanitizeText(parsed.data.shipping_address.address_line),
        city: sanitizeText(parsed.data.shipping_address.city),
        state: sanitizeText(parsed.data.shipping_address.state),
        pincode: parsed.data.shipping_address.pincode,
        landmark: parsed.data.shipping_address.landmark
          ? sanitizeText(parsed.data.shipping_address.landmark)
          : undefined,
      },
      payment_method: parsed.data.payment_method as PaymentMethod,
      utr_reference: parsed.data.utr_reference ? sanitizeText(parsed.data.utr_reference) : undefined,
      notes: parsed.data.notes ? sanitizeText(parsed.data.notes) : undefined,
    });

    // Non-blocking notification dispatch
    void dispatchNewOrderNotifications(db, order).catch(() => {});

    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Order creation failed.' });
  }
});

apiRouter.get('/orders/my-orders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ orders: db.listOrdersByUser(req.session!.userId) });
});

apiRouter.get('/orders/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const order = db.getOrderById(String(req.params.id));
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (req.session!.role !== 'admin' && order.user_id !== req.session!.userId) {
    res.status(403).json({ error: 'Forbidden. You can only access your own orders.' });
    return;
  }
  res.json({ order });
});

// ================= PAYMENTS (RAZORPAY + WEBHOOK) =================
apiRouter.post('/payments/create-order', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = z.object({ order_id: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Order ID is required.' });
    return;
  }
  const order = db.getOrderById(parsed.data.order_id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.user_id !== req.session!.userId && req.session!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    res.status(503).json({
      error:
        'Online Razorpay payment keys are not configured yet. Please complete this order via Cash on Delivery or Manual Bank Transfer, or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.',
      configured: false,
    });
    return;
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(order.total_amount * 100),
        currency: 'INR',
        receipt: order.order_number,
        notes: { order_id: order.id, order_number: order.order_number },
      }),
    });
    if (!rzpRes.ok) {
      res.status(502).json({ error: 'Failed to create payment order with Razorpay.' });
      return;
    }
    const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
    db.attachProviderOrderId(order.id, rzpOrder.id);
    res.json({
      key_id: keyId,
      razorpay_order_id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      order_number: order.order_number,
    });
  } catch {
    res.status(502).json({ error: 'Unable to reach Razorpay payment gateway.' });
  }
});

apiRouter.post('/payments/verify', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({
      order_id: z.string().min(1),
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Missing payment verification fields.' });
    return;
  }
  const order = db.getOrderById(parsed.data.order_id);
  if (!order || (order.user_id !== req.session!.userId && req.session!.role !== 'admin')) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  if (!secret) {
    res.status(503).json({ error: 'Payment secret is not configured on the server.' });
    return;
  }
  const valid = verifyRazorpaySignature({
    orderId: parsed.data.razorpay_order_id,
    paymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
    secret,
  });
  if (!valid) {
    db.recordPaymentFailure(order.id, 'Invalid Razorpay signature verification');
    res.status(400).json({ error: 'Payment signature verification failed.' });
    return;
  }
  const updated = db.markPaymentVerified({
    orderId: order.id,
    transactionId: parsed.data.razorpay_payment_id,
    verifiedBy: 'Razorpay Signature Verification',
    signatureVerified: true,
    note: 'Online payment cryptographically verified.',
  });
  if (updated) {
    void dispatchOrderStatusNotification(db, updated, 'Payment confirmed.').catch(() => {});
  }
  res.json({ verified: true, order: updated });
});

apiRouter.post('/payments/webhook', (req: AuthenticatedRequest, res: Response) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = req.rawBody || '';
  if (!secret || !verifyWebhookSignature(rawBody, signature, secret)) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }
  const eventId = String(req.headers['x-razorpay-event-id'] || crypto.createHash('sha256').update(rawBody).digest('hex'));
  if (db.hasProcessedWebhook(eventId)) {
    res.json({ received: true, duplicate: true });
    return;
  }
  try {
    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            notes?: { order_id?: string };
          };
        };
      };
    };
    const entity = payload.payload?.payment?.entity;
    const orderId = entity?.notes?.order_id;
    if (payload.event === 'payment.captured' && orderId && entity?.id) {
      db.markPaymentVerified({
        orderId,
        transactionId: entity.id,
        verifiedBy: 'Razorpay Webhook',
        signatureVerified: true,
        note: 'Captured payment confirmed via webhook.',
      });
    } else if (payload.event === 'payment.failed' && orderId) {
      db.recordPaymentFailure(orderId, 'Payment failed notification from Razorpay webhook.');
    }
    db.markWebhookProcessed(eventId);
    res.json({ received: true });
  } catch {
    res.status(400).json({ error: 'Malformed webhook payload.' });
  }
});

// ================= CONTACT =================
apiRouter.post('/contact', (req: Request, res: Response) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required fields.' });
    return;
  }
  const enquiry = db.createEnquiry({
    name: sanitizeText(parsed.data.name),
    email: parsed.data.email,
    phone: sanitizeText(parsed.data.phone),
    company: parsed.data.company ? sanitizeText(parsed.data.company) : undefined,
    subject: sanitizeText(parsed.data.subject),
    message: sanitizeText(parsed.data.message),
  });
  void dispatchEnquiryNotification(db, enquiry).catch(() => {});
  res.status(201).json({ enquiry, message: 'Thank you. Your enquiry has been submitted to our sales team.' });
});

// ================= ADMIN AUTH & FIRST-RUN BOOTSTRAP =================
apiRouter.get('/admin/status', (_req: Request, res: Response) => {
  res.json({
    needs_setup: !db.isAdminConfiguredViaEnv() && !db.hasClaimedAdmin(),
    env_configured: db.isAdminConfiguredViaEnv(),
    configured_email: process.env.ADMIN_EMAIL?.trim() || undefined,
  });
});

apiRouter.post('/admin/bootstrap', (req: Request, res: Response) => {
  if (db.isAdminConfiguredViaEnv() || db.hasClaimedAdmin()) {
    res.status(403).json({ error: 'Administrator setup is already locked.' });
    return;
  }
  const parsed = z
    .object({
      full_name: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      password: z.string().min(8, 'Use a password of at least 8 characters').max(120),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields.' });
    return;
  }
  try {
    const admin = db.bootstrapAdmin({
      full_name: sanitizeText(parsed.data.full_name),
      email: parsed.data.email,
      password_hash: hashPassword(parsed.data.password),
    });
    const session = createSession({
      userId: admin.id,
      email: admin.email,
      role: 'admin',
      fullName: admin.full_name,
    });
    res.status(201).json({
      token: session.token,
      admin: { id: admin.id, full_name: admin.full_name, email: admin.email, role: 'admin' },
    });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : 'Setup failed.' });
  }
});

const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

apiRouter.post('/admin/login', (req: Request, res: Response) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' });
    return;
  }
  const envPass = process.env.ADMIN_SETUP_PASSWORD?.trim();
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (envPass) {
    const emailMatches = !envEmail || parsed.data.email.trim().toLowerCase() === envEmail;
    if (emailMatches && timingSafeStringEqual(parsed.data.password, envPass)) {
      const session = createSession({
        userId: 'admin_env_owner',
        email: parsed.data.email.trim().toLowerCase(),
        role: 'admin',
        fullName: 'Company Owner',
      });
      res.json({
        token: session.token,
        admin: {
          id: 'admin_env_owner',
          full_name: 'Company Owner',
          email: parsed.data.email.trim().toLowerCase(),
          role: 'admin',
        },
      });
      return;
    }
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const admin = db.getAdminByEmail(parsed.data.email);
  if (!admin || !verifyPassword(parsed.data.password, admin.password_hash)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }
  const session = createSession({
    userId: admin.id,
    email: admin.email,
    role: 'admin',
    fullName: admin.full_name,
  });
  res.json({
    token: session.token,
    admin: { id: admin.id, full_name: admin.full_name, email: admin.email, role: 'admin' },
  });
});

// ================= PROTECTED ADMIN ENDPOINTS =================
apiRouter.get('/admin/dashboard', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json(db.getDashboardData());
});

apiRouter.get('/admin/analytics', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json(db.getDashboardData());
});

apiRouter.get('/admin/orders', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ orders: db.listAllOrders() });
});

apiRouter.get('/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const order = db.getOrderById(String(req.params.id));
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order });
});

apiRouter.patch('/admin/orders/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({
      status: z.enum(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned']),
      note: z.string().trim().max(400).optional().default(''),
      payment_status: z.enum(['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded']).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status payload.' });
    return;
  }
  const updated = db.updateOrderStatus({
    orderId: String(req.params.id),
    status: parsed.data.status as OrderStatus,
    note: sanitizeText(parsed.data.note),
    changedBy: req.session!.fullName,
    paymentStatus: parsed.data.payment_status as PaymentStatus | undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  void dispatchOrderStatusNotification(db, updated, parsed.data.note).catch(() => {});
  res.json({ order: updated });
});

apiRouter.post('/admin/orders/:id/verify-payment', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({
      transaction_id: z.string().trim().max(120).optional().default('MANUAL-VERIFIED'),
      note: z.string().trim().max(300).optional().default('Offline payment verified by owner.'),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification data.' });
    return;
  }
  const updated = db.markPaymentVerified({
    orderId: String(req.params.id),
    transactionId: sanitizeText(parsed.data.transaction_id),
    verifiedBy: req.session!.fullName,
    signatureVerified: false,
    note: sanitizeText(parsed.data.note),
  });
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  void dispatchOrderStatusNotification(db, updated, 'Payment verified manually.').catch(() => {});
  res.json({ order: updated });
});

apiRouter.post('/admin/orders/:id/refund', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({
      amount: z.number().positive(),
      reason: z.string().trim().min(3).max(300),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid refund amount and reason.' });
    return;
  }
  const refund = db.processRefund({
    orderId: String(req.params.id),
    amount: parsed.data.amount,
    reason: sanitizeText(parsed.data.reason),
    processedBy: req.session!.fullName,
  });
  if (!refund) {
    res.status(404).json({ error: 'Order or payment not found.' });
    return;
  }
  res.status(201).json({ refund, order: db.getOrderById(String(req.params.id)) });
});

apiRouter.get('/admin/customers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ customers: db.listCustomers() });
});

apiRouter.get('/admin/products', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ products: db.listProducts({ includeInactive: true }) });
});

apiRouter.post('/admin/products', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product fields.' });
    return;
  }
  try {
    const product = db.createProduct(
      {
        ...parsed.data,
        image_url: safeImageUrl(parsed.data.image_url),
        gallery_urls: parsed.data.gallery_urls?.map((u) => safeImageUrl(u)),
      },
      req.session!.fullName
    );
    res.status(201).json({ product });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product.' });
  }
});

apiRouter.patch('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update.' });
    return;
  }
  try {
    const updated = db.updateProduct(
      String(req.params.id),
      {
        ...parsed.data,
        image_url: parsed.data.image_url ? safeImageUrl(parsed.data.image_url) : undefined,
        gallery_urls: parsed.data.gallery_urls?.map((u) => safeImageUrl(u)),
      },
      req.session!.fullName
    );
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
  }
});

apiRouter.delete('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const ok = db.deleteProduct(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.post('/admin/inventory/adjust', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z
    .object({
      product_id: z.string().min(1),
      delta: z.number().int().min(-10000).max(10000),
      reason: z.string().trim().min(2).max(200),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stock adjustment.' });
    return;
  }
  const updated = db.adjustStock(
    parsed.data.product_id,
    parsed.data.delta,
    sanitizeText(parsed.data.reason),
    req.session!.fullName
  );
  if (!updated) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: updated });
});

apiRouter.get('/admin/inventory', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({
    products: db.listProducts({ includeInactive: true }),
    transactions: db.listInventoryTransactions(),
  });
});

apiRouter.get('/admin/categories', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ categories: db.listCategories(true) });
});

apiRouter.post('/admin/categories', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category data.' });
    return;
  }
  try {
    const category = db.createCategory({
      ...parsed.data,
      image_url: safeImageUrl(parsed.data.image_url),
    });
    res.status(201).json({ category });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Category error.' });
  }
});

apiRouter.patch('/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = categorySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category update.' });
    return;
  }
  try {
    const updated = db.updateCategory(String(req.params.id), {
      ...parsed.data,
      image_url: parsed.data.image_url ? safeImageUrl(parsed.data.image_url) : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
  }
});

apiRouter.get('/admin/payments', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ payments: db.listPayments() });
});

apiRouter.get('/admin/enquiries', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ enquiries: db.listEnquiries() });
});

apiRouter.patch('/admin/enquiries/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = z.object({ status: z.enum(['New', 'Reviewed', 'Resolved']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const updated = db.updateEnquiryStatus(String(req.params.id), parsed.data.status);
  if (!updated) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  res.json({ enquiry: updated });
});

apiRouter.get('/admin/notifications', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ notifications: db.listNotifications() });
});

apiRouter.get('/admin/settings', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ settings: db.getPublicSettings() });
});

apiRouter.patch('/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    company_name: z.string().trim().min(2).max(120).optional(),
    tagline: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().min(5).max(500).optional(),
    phone: z.string().trim().min(8).max(24).optional(),
    whatsapp: z.string().trim().min(8).max(24).optional(),
    email: z.string().trim().email().optional(),
    address: z.string().trim().min(3).max(250).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    pincode: z.string().trim().min(4).max(12).optional(),
    gstin: z.string().trim().max(40).optional(),
    tax_rate_percent: z.number().min(0).max(28).optional(),
    shipping_flat_rate: z.number().min(0).max(50000).optional(),
    free_shipping_threshold: z.number().min(0).max(1000000).optional(),
    cod_enabled: z.boolean().optional(),
    bank_transfer_enabled: z.boolean().optional(),
    razorpay_enabled: z.boolean().optional(),
    bank_account_name: z.string().trim().max(120).optional(),
    bank_name: z.string().trim().max(120).optional(),
    bank_account_number: z.string().trim().max(60).optional(),
    bank_ifsc: z.string().trim().max(30).optional(),
    bank_branch: z.string().trim().max(120).optional(),
    maps_embed_query: z.string().trim().max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
    return;
  }
  const updated = db.updateSettings(parsed.data);
  res.json({ settings: { ...updated, ...db.getPublicSettings() } });
});
