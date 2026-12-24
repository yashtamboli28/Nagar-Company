import axios from 'axios';
import type {
  Address,
  AdminDashboardData,
  BusinessSettings,
  CartItem,
  Category,
  ContactEnquiry,
  InventoryTransaction,
  NotificationLog,
  Order,
  OrderStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Product,
  Profile,
} from '../shared/types';

export interface PublicConfig extends BusinessSettings {
  razorpay_configured: boolean;
  razorpay_key_id?: string;
  email_configured: boolean;
  whatsapp_configured: boolean;
}

export interface CartResponse {
  items: CartItem[];
  subtotal: number;
  tax_amount: number;
  shipping_charge: number;
  total_amount: number;
}

let customerToken: string | null = null;
let adminToken: string | null = null;

export function setCustomerToken(token: string | null): void {
  customerToken = token;
}

export function getCustomerToken(): string | null {
  return customerToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const apiBaseUrl = configuredApiBase
  ? configuredApiBase.endsWith('/api')
    ? configuredApiBase
    : `${configuredApiBase}/api`
  : '/api';

export const http = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const url = config.url || '';
  const isAdminRoute = url.startsWith('/admin') && !url.startsWith('/admin/login') && !url.startsWith('/admin/bootstrap') && !url.startsWith('/admin/status');
  const token = isAdminRoute ? adminToken : customerToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use((response) => {
  if (typeof response.data === 'string') {
    throw new Error('Backend API returned HTML instead of JSON. Please verify the API server is running and configured.');
  }
  return response;
});

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    if (data && typeof data === 'object' && data.error) return data.error;
    return err.message || 'Network request failed.';
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Please try again.';
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export const api = {
  getPublicConfig: () => http.get<PublicConfig>('/config/public').then((r) => r.data),
  getCategories: () => http.get<{ categories: Category[] }>('/categories').then((r) => asArray<Category>(r.data?.categories)),
  getProducts: (params?: Record<string, string | number | boolean | undefined>) =>
    http.get<{ products: Product[] }>('/products', { params }).then((r) => asArray<Product>(r.data?.products)),
  getProduct: (id: string) =>
    http.get<{ product: Product; related: Product[] }>(`/products/${encodeURIComponent(id)}`).then((r) => ({
      product: r.data.product,
      related: asArray<Product>(r.data.related),
    })),

  register: (payload: { full_name: string; email?: string; phone: string; password: string }) =>
    http.post<{ token: string; user: Profile }>('/auth/register', payload).then((r) => r.data),
  login: (payload: { identifier: string; password: string }) =>
    http.post<{ token: string; user: Profile }>('/auth/login', payload).then((r) => r.data),
  forgotPassword: (identifier: string) =>
    http.post<{ message: string }>('/auth/forgot-password', { identifier }).then((r) => r.data),
  logout: () => http.post('/auth/logout').then((r) => r.data),
  getMe: () => http.get<{ user: Profile }>('/auth/me').then((r) => r.data.user),

  updateProfile: (payload: { full_name?: string; phone?: string; email?: string }) =>
    http.patch<{ profile: Profile }>('/profile', payload).then((r) => r.data.profile),
  changePassword: (payload: { current_password: string; new_password: string }) =>
    http.post<{ message: string }>('/profile/change-password', payload).then((r) => r.data),

  getAddresses: () => http.get<{ addresses: Address[] }>('/addresses').then((r) => asArray<Address>(r.data?.addresses)),
  addAddress: (payload: Omit<Address, 'id' | 'user_id' | 'created_at'>) =>
    http.post<{ address: Address }>('/addresses', payload).then((r) => r.data.address),
  deleteAddress: (id: string) => http.delete(`/addresses/${encodeURIComponent(id)}`).then((r) => r.data),

  getCart: () => http.get<CartResponse>('/cart').then((r) => r.data),
  addCartItem: (product_id: string, quantity: number) =>
    http.post<CartResponse>('/cart/items', { product_id, quantity }).then((r) => r.data),
  updateCartItem: (itemId: string, quantity: number) =>
    http.patch<CartResponse>(`/cart/items/${encodeURIComponent(itemId)}`, { quantity }).then((r) => r.data),
  removeCartItem: (itemId: string) =>
    http.delete<CartResponse>(`/cart/items/${encodeURIComponent(itemId)}`).then((r) => r.data),

  createOrder: (payload: {
    items: Array<{ product_id: string; quantity: number }>;
    shipping_address: {
      full_name: string;
      phone: string;
      email: string;
      address_line: string;
      city: string;
      state: string;
      pincode: string;
      landmark?: string;
    };
    payment_method: PaymentMethod;
    utr_reference?: string;
    notes?: string;
  }) => http.post<{ order: Order }>('/orders', payload).then((r) => r.data.order),
  getMyOrders: () => http.get<{ orders: Order[] }>('/orders/my-orders').then((r) => asArray<Order>(r.data?.orders)),
  getOrder: (id: string) => http.get<{ order: Order }>(`/orders/${encodeURIComponent(id)}`).then((r) => r.data.order),

  createRazorpayOrder: (order_id: string) =>
    http
      .post<{ key_id: string; razorpay_order_id: string; amount: number; currency: string; order_number: string }>(
        '/payments/create-order',
        { order_id }
      )
      .then((r) => r.data),
  verifyRazorpayPayment: (payload: {
    order_id: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => http.post<{ verified: boolean; order: Order }>('/payments/verify', payload).then((r) => r.data),

  submitContact: (payload: {
    name: string;
    email: string;
    phone: string;
    company?: string;
    subject: string;
    message: string;
  }) => http.post<{ enquiry: ContactEnquiry; message: string }>('/contact', payload).then((r) => r.data),

  // Admin API
  getAdminStatus: () =>
    http
      .get<{ needs_setup: boolean; env_configured: boolean; configured_email?: string }>('/admin/status')
      .then((r) => r.data),
  bootstrapAdmin: (payload: { full_name: string; email: string; password: string }) =>
    http
      .post<{ token: string; admin: { id: string; full_name: string; email: string; role: 'admin' } }>(
        '/admin/bootstrap',
        payload
      )
      .then((r) => r.data),
  adminLogin: (payload: { email: string; password: string }) =>
    http
      .post<{ token: string; admin: { id: string; full_name: string; email: string; role: 'admin' } }>(
        '/admin/login',
        payload
      )
      .then((r) => r.data),
  adminDashboard: () => http.get<AdminDashboardData>('/admin/dashboard').then((r) => r.data),
  adminOrders: () => http.get<{ orders: Order[] }>('/admin/orders').then((r) => asArray<Order>(r.data?.orders)),
  adminUpdateOrderStatus: (id: string, payload: { status: OrderStatus; note?: string; payment_status?: PaymentStatus }) =>
    http.patch<{ order: Order }>(`/admin/orders/${encodeURIComponent(id)}/status`, payload).then((r) => r.data.order),
  adminVerifyPayment: (id: string, payload: { transaction_id?: string; note?: string }) =>
    http
      .post<{ order: Order }>(`/admin/orders/${encodeURIComponent(id)}/verify-payment`, payload)
      .then((r) => r.data.order),
  adminRefund: (id: string, payload: { amount: number; reason: string }) =>
    http.post<{ order: Order }>(`/admin/orders/${encodeURIComponent(id)}/refund`, payload).then((r) => r.data.order),
  adminCustomers: () =>
    http
      .get<{ customers: Array<Profile & { total_orders: number; total_purchases: number; orders: Order[] }> }>(
        '/admin/customers'
      )
      .then((r) => asArray<Profile & { total_orders: number; total_purchases: number; orders: Order[] }>(r.data?.customers)),
  adminProducts: () => http.get<{ products: Product[] }>('/admin/products').then((r) => asArray<Product>(r.data?.products)),
  adminCreateProduct: (payload: Record<string, unknown>) =>
    http.post<{ product: Product }>('/admin/products', payload).then((r) => r.data.product),
  adminUpdateProduct: (id: string, payload: Record<string, unknown>) =>
    http.patch<{ product: Product }>(`/admin/products/${encodeURIComponent(id)}`, payload).then((r) => r.data.product),
  adminDeleteProduct: (id: string) =>
    http.delete(`/admin/products/${encodeURIComponent(id)}`).then((r) => r.data),
  adminInventory: () =>
    http
      .get<{ products: Product[]; transactions: InventoryTransaction[] }>('/admin/inventory')
      .then((r) => ({
        products: asArray<Product>(r.data?.products),
        transactions: asArray<InventoryTransaction>(r.data?.transactions),
      })),
  adminAdjustStock: (payload: { product_id: string; delta: number; reason: string }) =>
    http.post<{ product: Product }>('/admin/inventory/adjust', payload).then((r) => r.data.product),
  adminCategories: () => http.get<{ categories: Category[] }>('/admin/categories').then((r) => asArray<Category>(r.data?.categories)),
  adminCreateCategory: (payload: Record<string, unknown>) =>
    http.post<{ category: Category }>('/admin/categories', payload).then((r) => r.data.category),
  adminUpdateCategory: (id: string, payload: Record<string, unknown>) =>
    http.patch<{ category: Category }>(`/admin/categories/${encodeURIComponent(id)}`, payload).then((r) => r.data.category),
  adminPayments: () => http.get<{ payments: Payment[] }>('/admin/payments').then((r) => asArray<Payment>(r.data?.payments)),
  adminEnquiries: () => http.get<{ enquiries: ContactEnquiry[] }>('/admin/enquiries').then((r) => asArray<ContactEnquiry>(r.data?.enquiries)),
  adminUpdateEnquiry: (id: string, status: ContactEnquiry['status']) =>
    http.patch<{ enquiry: ContactEnquiry }>(`/admin/enquiries/${encodeURIComponent(id)}`, { status }).then((r) => r.data.enquiry),
  adminNotifications: () =>
    http.get<{ notifications: NotificationLog[] }>('/admin/notifications').then((r) => asArray<NotificationLog>(r.data?.notifications)),
  adminGetSettings: () => http.get<{ settings: PublicConfig }>('/admin/settings').then((r) => r.data.settings),
  adminUpdateSettings: (payload: Partial<BusinessSettings>) =>
    http.patch<{ settings: PublicConfig }>('/admin/settings', payload).then((r) => r.data.settings),
};
