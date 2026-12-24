# Deployment & Integration Guide — NAGAR & COMPANY

## Environment Variables
Configure secrets strictly on the server (never commit `.env` files to version control):

- `APP_URL`: Deployed public URL (used for CORS and order alert links).
- `ADMIN_EMAIL` & `ADMIN_SETUP_PASSWORD`: Optional server-configured owner credentials. When omitted, the first visit to `/admin` provides a one-time setup form that locks after claiming.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: Enable online UPI, card, and net-banking checkout with HMAC verification.
- `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_NOTIFICATION_EMAIL`: Enable transactional email alerts for new orders, status changes, and contact enquiries.
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `OWNER_WHATSAPP_NUMBER`: Enable official WhatsApp Business Cloud API alerts to the company owner.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Used when deploying against Supabase PostgreSQL.

## Supabase Database Setup
1. Create a new Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` in the SQL Editor to create all 17 tables, constraints, indexes, and Row Level Security policies.
3. Run `supabase/seed.sql` to populate the six approved commercial/agricultural/industrial wheel-rim categories and initial business settings.
4. Create your first owner user in Supabase Auth and insert their `profiles.id` into `public.admin_users`.

## Razorpay Setup
1. Obtain Test Mode keys from the Razorpay Dashboard.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to server secrets.
3. Add a webhook pointing to `<APP_URL>/api/payments/webhook` subscribed to `payment.captured` and `payment.failed`, and save the webhook secret in `RAZORPAY_WEBHOOK_SECRET`.

## Build & Run
- Development: `npm run dev`
- Production build: `npm run build`
- Production server: `npm run start`
