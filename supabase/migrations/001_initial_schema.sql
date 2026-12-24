-- NAGAR & COMPANY — Complete PostgreSQL / Supabase Schema (17 Tables)
-- Strict Business Rule: Commercial, heavy, agricultural & industrial wheel rims ONLY.
-- No passenger-car or SUV rim categories or products.

create extension if not exists "pgcrypto";

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. admin_users
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Helper for RLS admin checks
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active = true
  );
$$;

-- 3. addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Delivery Address',
  full_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  state text not null,
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  landmark text default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_addresses_user on public.addresses(user_id);

-- 4. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (lower(name) !~ '\m(car|cars|passenger|sedan|hatchback|suv)\M'),
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  sort_order integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (lower(name) !~ '\m(passenger car|hatchback|sedan|suv rim|car rim)\M'),
  slug text not null unique,
  sku text not null unique,
  description text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  price numeric(12,2) not null check (price > 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 6 check (low_stock_threshold >= 0),
  material text not null,
  finish text not null,
  rim_diameter text not null,
  rim_width text not null,
  bolt_pattern text default '',
  "offset" text default '',
  centre_bore text default '',
  load_capacity text default '',
  weight_kg text default '',
  vehicle_application text not null,
  compatibility text default '',
  specifications jsonb not null default '{}'::jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active, is_featured);

-- 6. product_images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text default '',
  sort_order integer not null default 1
);
create index if not exists idx_product_images_product on public.product_images(product_id);

-- 7. carts
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. cart_items
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id)
);

-- 9. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping_charge numeric(12,2) not null default 0 check (shipping_charge >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('razorpay', 'cod', 'bank_transfer')),
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded')),
  order_status text not null default 'Pending' check (order_status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned')),
  utr_reference text,
  shipping_address_snapshot jsonb not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(order_status, payment_status);

-- 10. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text not null,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null
);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- 11. payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  method text not null check (method in ('razorpay', 'cod', 'bank_transfer')),
  status text not null default 'Pending',
  amount numeric(12,2) not null,
  provider_order_id text,
  transaction_id text unique,
  utr_reference text,
  signature_verified boolean not null default false,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. refunds
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  payment_id uuid not null references public.payments(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  reason text not null,
  status text not null default 'Processed' check (status in ('Pending', 'Processed')),
  processed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 13. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email', 'whatsapp')),
  recipient text not null,
  event_type text not null,
  subject text not null,
  body text not null,
  status text not null,
  error_message text,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 14. order_status_history
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text default '',
  changed_by text not null,
  created_at timestamptz not null default now()
);

-- 15. contact_enquiries
create table if not exists public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  company text,
  subject text not null,
  message text not null,
  status text not null default 'New' check (status in ('New', 'Reviewed', 'Resolved')),
  created_at timestamptz not null default now()
);

-- 16. inventory_transactions
create table if not exists public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  delta integer not null,
  previous_stock integer not null,
  new_stock integer not null,
  reason text not null,
  order_id uuid references public.orders(id) on delete set null,
  performed_by text not null,
  created_at timestamptz not null default now()
);

-- 17. business_settings
create table if not exists public.business_settings (
  id integer primary key default 1 check (id = 1),
  company_name text not null default 'NAGAR & COMPANY',
  tagline text not null default 'STRONGER • SAFER • LONGER',
  description text not null default 'Manufacturers and suppliers of all types of wheel rims.',
  logo_url text,
  phone text not null default '+91 8302666504',
  whatsapp text not null default '918302666504',
  email text not null default 'sales@nagarcompany.in',
  address text,
  city text,
  state text,
  pincode text,
  gstin text,
  tax_rate_percent numeric(5,2) not null default 18,
  shipping_flat_rate numeric(10,2) not null default 850,
  free_shipping_threshold numeric(12,2) not null default 20000,
  cod_enabled boolean not null default true,
  bank_transfer_enabled boolean not null default true,
  razorpay_enabled boolean not null default true,
  bank_account_name text,
  bank_name text,
  bank_account_number text,
  bank_ifsc text,
  bank_branch text,
  updated_at timestamptz not null default now()
);

-- ================= ROW LEVEL SECURITY =================
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.notifications enable row level security;
alter table public.order_status_history enable row level security;
alter table public.contact_enquiries enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.business_settings enable row level security;

-- Public catalog read
create policy "Public read active categories" on public.categories for select using (is_active = true or public.is_admin());
create policy "Public read active products" on public.products for select using (is_active = true or public.is_admin());
create policy "Public read product images" on public.product_images for select using (true);
create policy "Public read settings" on public.business_settings for select using (true);
create policy "Public insert contact enquiries" on public.contact_enquiries for insert with check (true);

-- Customer self-access
create policy "Own profile read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));
create policy "Own addresses all" on public.addresses for all using (auth.uid() = user_id or public.is_admin());
create policy "Own cart all" on public.carts for all using (auth.uid() = user_id or public.is_admin());
create policy "Own cart items all" on public.cart_items for all using (
  exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))
);
create policy "Own orders read" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Own order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "Own payments read" on public.payments for select using (auth.uid() = user_id or public.is_admin());
create policy "Own order history read" on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);

-- Admin full access
create policy "Admin manage categories" on public.categories for all using (public.is_admin());
create policy "Admin manage products" on public.products for all using (public.is_admin());
create policy "Admin manage images" on public.product_images for all using (public.is_admin());
create policy "Admin manage orders" on public.orders for all using (public.is_admin());
create policy "Admin manage payments" on public.payments for all using (public.is_admin());
create policy "Admin manage refunds" on public.refunds for all using (public.is_admin());
create policy "Admin manage notifications" on public.notifications for all using (public.is_admin());
create policy "Admin manage enquiries" on public.contact_enquiries for all using (public.is_admin());
create policy "Admin manage inventory" on public.inventory_transactions for all using (public.is_admin());
create policy "Admin manage settings" on public.business_settings for all using (public.is_admin());
create policy "Admin read admin_users" on public.admin_users for select using (public.is_admin());
