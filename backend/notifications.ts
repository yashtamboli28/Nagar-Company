import type { BusinessSettings, ContactEnquiry, NotificationLog, Order } from '../src/shared/types.ts';
import { formatINR } from '../src/shared/types.ts';
import { generateId } from './security.ts';

interface NotificationStore {
  recordNotification: (entry: NotificationLog) => void;
  getSettings: () => BusinessSettings;
}

async function sendEmailViaResend(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; status: 'sent' | 'logged_unconfigured' | 'failed'; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || 'orders@nagarcompany.in';
  if (!apiKey) {
    return { ok: true, status: 'logged_unconfigured' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
    });
    if (!res.ok) {
      return { ok: false, status: 'failed', error: `Email provider returned HTTP ${res.status}` };
    }
    return { ok: true, status: 'sent' };
  } catch (err) {
    return {
      ok: false,
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email delivery error',
    };
  }
}

async function sendWhatsAppMessage(params: {
  to: string;
  body: string;
}): Promise<{ ok: boolean; status: 'sent' | 'logged_unconfigured' | 'failed'; error?: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    return { ok: true, status: 'logged_unconfigured' };
  }
  const normalizedPhone = params.to.replace(/[^0-9]/g, '');
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizedPhone,
        type: 'text',
        text: { body: params.body },
      }),
    });
    if (!res.ok) {
      return { ok: false, status: 'failed', error: `WhatsApp API returned HTTP ${res.status}` };
    }
    return { ok: true, status: 'sent' };
  } catch (err) {
    return {
      ok: false,
      status: 'failed',
      error: err instanceof Error ? err.message : 'WhatsApp delivery error',
    };
  }
}

export async function dispatchNewOrderNotifications(
  store: NotificationStore,
  order: Order
): Promise<void> {
  const settings = store.getSettings();
  const ownerEmail = process.env.OWNER_NOTIFICATION_EMAIL?.trim() || settings.email;
  const ownerWhatsApp = process.env.OWNER_WHATSAPP_NUMBER?.trim() || settings.whatsapp;
  const itemsText = order.items
    .map((item) => `- ${item.product_name} (${item.sku}) x ${item.quantity} = ${formatINR(item.line_total)}`)
    .join('\n');
  const addr = order.shipping_address_snapshot;
  const addressLine = `${addr.address_line}, ${addr.city}, ${addr.state} - ${addr.pincode}`;
  const appUrl = process.env.APP_URL?.trim() || '';
  const adminLink = appUrl ? `${appUrl}/admin` : '/admin';

  // 1. Owner Email Alert
  const ownerSubject = `New Order Alert: ${order.order_number} (${formatINR(order.total_amount)})`;
  const ownerBody = [
    `New order received on ${settings.company_name}`,
    `Order ID: ${order.order_number}`,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Email: ${order.customer_email || 'Not provided'}`,
    `Delivery Address: ${addressLine}`,
    `Payment Method: ${order.payment_method.toUpperCase()}`,
    `Payment Status: ${order.payment_status}`,
    order.utr_reference ? `Bank Transfer UTR: ${order.utr_reference}` : '',
    '',
    'Products Ordered:',
    itemsText,
    '',
    `Total Payable: ${formatINR(order.total_amount)}`,
    `Manage Order: ${adminLink}`,
  ]
    .filter(Boolean)
    .join('\n');

  const ownerEmailRes = await sendEmailViaResend({
    to: ownerEmail,
    subject: ownerSubject,
    text: ownerBody,
  });

  store.recordNotification({
    id: generateId('ntf'),
    channel: 'email',
    recipient: ownerEmail,
    event_type: 'admin_new_order',
    subject: ownerSubject,
    body: ownerBody,
    status: ownerEmailRes.status,
    error_message: ownerEmailRes.error,
    order_id: order.id,
    created_at: new Date().toISOString(),
  });

  // 2. Owner WhatsApp Alert
  const waBody = [
    `New Order: ${order.order_number}`,
    `Customer: ${order.customer_name} (${order.customer_phone})`,
    `Items: ${order.items.map((i) => `${i.product_name} x${i.quantity}`).join(', ')}`,
    `Total: ${formatINR(order.total_amount)}`,
    `Payment: ${order.payment_method.toUpperCase()} / ${order.payment_status}`,
    `City: ${addr.city}, ${addr.state}`,
  ].join('\n');

  const waRes = await sendWhatsAppMessage({ to: ownerWhatsApp, body: waBody });
  store.recordNotification({
    id: generateId('ntf'),
    channel: 'whatsapp',
    recipient: ownerWhatsApp,
    event_type: 'admin_new_order',
    subject: `WhatsApp Order Alert: ${order.order_number}`,
    body: waBody,
    status: waRes.status,
    error_message: waRes.error,
    order_id: order.id,
    created_at: new Date().toISOString(),
  });

  // 3. Customer Confirmation Email (only when customer provided an email address)
  if (order.customer_email && order.customer_email.includes('@')) {
    const customerSubject = `Order Confirmation — ${order.order_number} | ${settings.company_name}`;
    const customerBody = [
      `Dear ${order.customer_name},`,
      '',
      `Thank you for your order with ${settings.company_name}.`,
      `Order Number: ${order.order_number}`,
      `Order Status: ${order.order_status}`,
      `Payment Method: ${order.payment_method.toUpperCase()} (${order.payment_status})`,
      '',
      'Items:',
      itemsText,
      '',
      `Subtotal: ${formatINR(order.subtotal)}`,
      `GST: ${formatINR(order.tax_amount)}`,
      `Shipping: ${formatINR(order.shipping_charge)}`,
      `Total Amount: ${formatINR(order.total_amount)}`,
      '',
      `Delivery Address: ${addressLine}`,
      `Support Phone: ${settings.phone}`,
    ].join('\n');

    const custRes = await sendEmailViaResend({
      to: order.customer_email,
      subject: customerSubject,
      text: customerBody,
    });

    store.recordNotification({
      id: generateId('ntf'),
      channel: 'email',
      recipient: order.customer_email,
      event_type: 'customer_order_confirmation',
      subject: customerSubject,
      body: customerBody,
      status: custRes.status,
      error_message: custRes.error,
      order_id: order.id,
      created_at: new Date().toISOString(),
    });
  }
}

export async function dispatchOrderStatusNotification(
  store: NotificationStore,
  order: Order,
  note: string
): Promise<void> {
  if (!order.customer_email || !order.customer_email.includes('@')) {
    return;
  }
  const settings = store.getSettings();
  const subject = `Order Update: ${order.order_number} is now ${order.order_status}`;
  const body = [
    `Dear ${order.customer_name},`,
    '',
    `Your order ${order.order_number} has been updated to: ${order.order_status}.`,
    note ? `Update Note: ${note}` : '',
    `Payment Status: ${order.payment_status}`,
    `Total Amount: ${formatINR(order.total_amount)}`,
    '',
    `For assistance, contact ${settings.company_name} at ${settings.phone}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const emailRes = await sendEmailViaResend({ to: order.customer_email, subject, text: body });
  store.recordNotification({
    id: generateId('ntf'),
    channel: 'email',
    recipient: order.customer_email,
    event_type: `order_status_${order.order_status.toLowerCase()}`,
    subject,
    body,
    status: emailRes.status,
    error_message: emailRes.error,
    order_id: order.id,
    created_at: new Date().toISOString(),
  });
}

export async function dispatchEnquiryNotification(
  store: NotificationStore,
  enquiry: ContactEnquiry
): Promise<void> {
  const settings = store.getSettings();
  const ownerEmail = process.env.OWNER_NOTIFICATION_EMAIL?.trim() || settings.email;
  const subject = `New Contact Enquiry: ${enquiry.subject}`;
  const body = [
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone}`,
    enquiry.company ? `Company: ${enquiry.company}` : '',
    '',
    enquiry.message,
  ]
    .filter(Boolean)
    .join('\n');

  const res = await sendEmailViaResend({ to: ownerEmail, subject, text: body });
  store.recordNotification({
    id: generateId('ntf'),
    channel: 'email',
    recipient: ownerEmail,
    event_type: 'admin_contact_enquiry',
    subject,
    body,
    status: res.status,
    error_message: res.error,
    created_at: new Date().toISOString(),
  });
}
