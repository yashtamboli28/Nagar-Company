# NAGAR & COMPANY — Commercial & Industrial Wheel Rims E-Commerce Platform

**STRONGER • SAFER • LONGER**  
Manufacturers & suppliers of wheel rims for trucks, buses, LCVs, trailers, tractors, agricultural, and industrial applications.

> Strict product policy: No passenger-car or SUV wheel rims are listed or permitted anywhere in this application.

## Features
- Brand-aligned storefront built from the official **NAGAR & COMPANY** logo (`#12345A`, `#2878B9`, `#E53935`, `#BFC8D2`, `#F4F6F8`).
- Full dynamic catalog with multi-facet filtering (category, application, diameter, width, material, finish, price range, stock), search, and sorting.
- Technical specification pages supporting flexible JSONB attributes per category.
- Customer accounts with `scrypt` password hashing, delivery address book, server-synced cart, checkout, order history, and printable GST invoices.
- Payment workflow supporting Cash on Delivery, Manual Bank Transfer (UTR submission & admin verification), and Razorpay online payment verification + idempotent webhooks.
- Separate protected Owner Admin Dashboard (`/admin`) with first-run account setup lock, live KPI metrics, Recharts revenue & orders analytics, order/status/refund management, product & category CRUD, customer directory, inventory adjustment audit log, enquiries, notification log, and business settings.
- Non-blocking email (Resend) and WhatsApp Business Cloud API notification dispatcher.
- Production-ready 17-table Supabase PostgreSQL migration (`supabase/migrations/001_initial_schema.sql`) with Row Level Security policies.

See `docs/API.md` and `docs/DEPLOYMENT.md` for endpoint and deployment instructions.
