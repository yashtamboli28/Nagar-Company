export type UserRole = 'customer' | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod = 'razorpay' | 'cod' | 'bank_transfer';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Partially Refunded';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string;
  is_default: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  category_id: string;
  category_name?: string;
  price: number;
  stock_quantity: number;
  low_stock_threshold: number;
  material: string;
  finish: string;
  rim_diameter: string;
  rim_width: string;
  bolt_pattern: string;
  offset: string;
  centre_bore: string;
  load_capacity: string;
  weight_kg: string;
  vehicle_application: string;
  compatibility: string;
  specifications: Record<string, string>;
  image_url: string;
  images: ProductImage[];
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  product?: Product;
  line_total?: number;
}

export interface ShippingAddressSnapshot {
  full_name: string;
  phone: string;
  email: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  sku: string;
  image_url: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string;
  changed_by: string;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  order_number: string;
  user_id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  provider_order_id?: string;
  transaction_id?: string;
  utr_reference?: string;
  signature_verified: boolean;
  verified_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Refund {
  id: string;
  order_id: string;
  payment_id: string;
  amount: number;
  reason: string;
  status: 'Processed' | 'Pending';
  processed_by: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  subtotal: number;
  shipping_charge: number;
  tax_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  utr_reference?: string;
  shipping_address_snapshot: ShippingAddressSnapshot;
  items: OrderItem[];
  status_history: OrderStatusHistory[];
  payment?: Payment;
  refunds?: Refund[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationLog {
  id: string;
  channel: 'email' | 'whatsapp';
  recipient: string;
  event_type: string;
  subject: string;
  body: string;
  status: 'sent' | 'logged_unconfigured' | 'failed';
  error_message?: string;
  order_id?: string;
  created_at: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  created_at: string;
}

export interface InventoryTransaction {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  delta: number;
  previous_stock: number;
  new_stock: number;
  reason: string;
  order_id?: string;
  performed_by: string;
  created_at: string;
}

export interface BusinessSettings {
  company_name: string;
  tagline: string;
  description: string;
  logo_url: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  tax_rate_percent: number;
  shipping_flat_rate: number;
  free_shipping_threshold: number;
  cod_enabled: boolean;
  bank_transfer_enabled: boolean;
  razorpay_enabled: boolean;
  bank_account_name: string;
  bank_name: string;
  bank_account_number: string;
  bank_ifsc: string;
  bank_branch: string;
  maps_embed_query: string;
  updated_at: string;
}

export interface AdminDashboardData {
  metrics: {
    total_revenue: number;
    total_orders: number;
    total_products: number;
    total_customers: number;
    pending_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    pending_payments: number;
    low_stock_products: number;
  };
  monthly_revenue: Array<{ month: string; revenue: number; orders: number }>;
  best_selling: Array<{ name: string; sku: string; units: number; revenue: number }>;
  category_sales: Array<{ category: string; revenue: number; units: number }>;
  recent_orders: Order[];
  low_stock_items: Product[];
}

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
