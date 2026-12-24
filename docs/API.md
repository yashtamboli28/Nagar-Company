# NAGAR & COMPANY — REST API Documentation

All endpoints are served under `/api`. Protected routes require `Authorization: Bearer <token>`.

## Public Config & Catalog
- `GET /api/config/public` — Returns public business settings and payment/notification configuration flags.
- `GET /api/categories` — Lists active commercial, agricultural, and industrial wheel-rim categories.
- `GET /api/products` — Supports `category`, `search`, `vehicle_application`, `rim_diameter`, `rim_width`, `material`, `finish`, `min_price`, `max_price`, `in_stock`, `featured`, and `sort`.
- `GET /api/products/:id` — Returns full product details, JSONB technical specifications, and related products.
- `POST /api/contact` — Validates and saves contact enquiries; dispatches owner alert notification.

## Customer Authentication & Account
- `POST /api/auth/register` — Registers a customer account with `scrypt` password hashing.
- `POST /api/auth/login` — Authenticates customer and returns Bearer session token.
- `POST /api/auth/forgot-password` — Neutral password recovery trigger.
- `POST /api/auth/logout` — Revokes active session token.
- `GET /api/auth/me` — Returns current authenticated user profile.
- `GET /api/profile` / `PATCH /api/profile` — Reads or updates customer details.
- `POST /api/profile/change-password` — Verifies current password and updates hash.
- `GET /api/addresses` / `POST /api/addresses` / `DELETE /api/addresses/:id` — Manages delivery addresses.

## Shopping Cart, Orders & Payments
- `GET /api/cart` / `POST /api/cart/items` / `PATCH /api/cart/items/:id` / `DELETE /api/cart/items/:id` — Server-synced cart operations with live stock checks.
- `POST /api/orders` — Recalculates subtotal, GST, shipping, and grand total on the server; reserves stock atomically; triggers non-blocking email and WhatsApp alerts.
- `GET /api/orders/my-orders` / `GET /api/orders/:id` — Customer order history scoped strictly to the signed-in owner.
- `POST /api/payments/create-order` — Creates a Razorpay server order when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured.
- `POST /api/payments/verify` — Verifies Razorpay HMAC-SHA256 payment signature.
- `POST /api/payments/webhook` — Verifies `x-razorpay-signature` against raw body with idempotent event tracking.

## Owner Admin Endpoints (Role: `admin`)
- `GET /api/admin/status` — Checks whether first-run owner setup is pending or locked.
- `POST /api/admin/bootstrap` — One-time owner admin account setup; locks permanently once claimed.
- `POST /api/admin/login` — Authenticates company owner (`ADMIN_SETUP_PASSWORD` env override or claimed admin record).
- `GET /api/admin/dashboard` / `GET /api/admin/analytics` — Live KPIs and chart aggregates.
- `GET /api/admin/orders` / `GET /api/admin/orders/:id` / `PATCH /api/admin/orders/:id/status` — Order management with automatic stock restoration on cancel/return.
- `POST /api/admin/orders/:id/verify-payment` — Manual verification of COD / bank transfer payments.
- `POST /api/admin/orders/:id/refund` — Records partial or full refunds.
- `GET /api/admin/products` / `POST /api/admin/products` / `PATCH /api/admin/products/:id` / `DELETE /api/admin/products/:id` — Product CRUD.
- `GET /api/admin/categories` / `POST /api/admin/categories` / `PATCH /api/admin/categories/:id` — Category management (excludes passenger-car / SUV categories).
- `GET /api/admin/customers` — Customer directory and purchase totals.
- `GET /api/admin/inventory` / `POST /api/admin/inventory/adjust` — Stock adjustments and audit log.
- `GET /api/admin/payments` / `GET /api/admin/enquiries` / `PATCH /api/admin/enquiries/:id` / `GET /api/admin/notifications`
- `GET /api/admin/settings` / `PATCH /api/admin/settings` — Business, GST, shipping, bank, and payment method toggles.
