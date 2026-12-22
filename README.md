# Merkato — Multi-Vendor E-Commerce Marketplace

A full-stack, multi-vendor e-commerce marketplace built with Next.js App Router, TypeScript, Tailwind CSS v4, PostgreSQL, Prisma ORM, NextAuth.js, Supabase Storage, and Chapa payments (`ETB`).

---

## Key Features

### Roles & Access Control
- **ADMIN**: Marketplace-wide overview (real-time paid sales, active stores, pending merchant applications, payment summaries, operational alerts), merchant application review (`APPROVED`, `REJECTED`, `SUSPENDED`), category management, product supervision, user management, and parent/merchant order monitoring.
- **MERCHANT**: Self-service merchant registration (`PENDING` review), store profile management, multi-image product CRUD, SKU & discount pricing (`ETB`), inventory movement tracking & low-stock alerts, and isolated per-store sub-order fulfillment (`CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED` / `REJECTED` / `CANCELLED`).
- **CUSTOMER**: Marketplace storefront with keyword search, category pills, `ETB` price-range filtering, sorting, public store pages (`/stores/[slug]`), multi-image product detail pages, multi-merchant shopping cart, saved delivery addresses, unified Chapa checkout, and per-merchant order tracking.

### Core Architecture
- **Multi-Vendor Order Splitting**: A single customer checkout creates one parent `order` and separate `merchantOrder` sub-orders per participating store, with immutable purchase-time `orderitem` snapshots.
- **Idempotent Chapa Finalization**: Shared `finalizeChapaPayment()` service (`lib/payments/chapa.ts`) verifies transactions directly against Chapa, validates amount, currency, and `tx_ref`, uses atomic conditional updates to prevent duplicate finalization under concurrent webhook + return-page polling, and deducts stock atomically with `gte` guards.
- **Strict Ownership & Security**: Server-side RBAC helpers (`lib/auth/rbac.ts`) re-verify live user roles, `isActive`, and `storeId` ownership from PostgreSQL on every request, never returning password hashes (`SAFE_USER_SELECT`).

---

## Technology Stack

- **Framework**: Next.js 16 (App Router) & React 19
- **Language**: TypeScript 5 (strict mode)
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Database & ORM**: PostgreSQL + Prisma ORM 6
- **Authentication**: NextAuth.js v4 (JWT + Credentials + bcrypt)
- **Payments**: Chapa Payment Gateway (`ETB`)
- **Media Storage**: Supabase Storage (server-side uploads with MIME & 5 MB size validation)
- **Validation**: Zod

---

## Project Structure

```text
app/
├── page.tsx                     # Marketplace storefront
├── stores/[slug]/page.tsx       # Public merchant store page
├── products/[id]/page.tsx       # Product detail + multi-image gallery
├── cart/page.tsx                # Store-grouped multi-merchant cart
├── checkout/page.tsx            # Unified address + Chapa checkout
├── account/page.tsx             # Customer profile & saved addresses
├── orders/                      # Customer order history & per-merchant tracking
├── payment/chapa/return/        # Chapa verification landing page
├── order/success/               # Authenticated payment receipt
├── merchant/
│   ├── register/                # Public merchant application
│   ├── page.tsx                 # Merchant overview & approval status
│   ├── store/                   # Store profile management
│   ├── products/                # Merchant product CRUD & inventory history
│   └── orders/                  # Merchant sub-order fulfillment
├── admin/
│   ├── page.tsx                 # Marketplace overview & alerts
│   ├── merchants/               # Merchant approval & store suspension
│   ├── categories/              # Category CRUD
│   ├── products/                # Marketplace product supervision
│   ├── orders/                  # Parent & sub-order management
│   └── users/                   # User & role management
└── api/                         # Route handlers (auth, cart, orders, chapa, merchant, admin)
lib/
├── auth/                        # auth-options.ts, rbac.ts
├── payments/                    # chapa.ts (initialize, HMAC verify, idempotent finalize)
├── services/                    # merchant.service.ts, order.service.ts, order-lifecycle.ts
├── validators/                  # Zod schemas
├── format.ts                    # ETB currency formatting, order/txRef generators
├── prisma.ts                    # Singleton Prisma client
└── supabase.ts                  # Validated Supabase Storage upload/delete
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+
- Local PostgreSQL 15+ (e.g., database `product_order_dev`)

### 2. Environment Variables
Configure `.env` / `.env.local` with the following variable names (never commit secret values):

- `DATABASE_URL` — Local PostgreSQL connection string
- `DIRECT_URL` — Direct PostgreSQL connection string for Prisma Migrate
- `NEXTAUTH_SECRET` — Random secret for NextAuth JWT signing
- `NEXTAUTH_URL` — Base URL (e.g., `http://localhost:3000`)
- `NEXT_PUBLIC_APP_URL` — Public app URL for Chapa return/webhook callbacks
- `CHAPA_SECRET_KEY` — Chapa API secret key (use Chapa test key locally)
- `CHAPA_WEBHOOK_SECRET` — Chapa webhook HMAC secret for signature verification
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL (for product image storage)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service-role key (server-side only)
- `SUPABASE_STORAGE_BUCKET` — Storage bucket name (defaults to `product-images`)
- `ADMIN_BOOTSTRAP_SECRET` — Secret header required by `POST /api/admin/bootstrap`
- `DEFAULT_ADMIN_EMAIL` — Initial administrator email
- `DEFAULT_ADMIN_PASSWORD` — Initial administrator password
- `RESEND_API_KEY` — Optional Resend API key for password reset emails (in local `development`, a safe preview link is shown when unconfigured)
- `EMAIL_FROM` — Optional sender address for transactional emails

### 3. Database Setup & Migrations

```bash
npm install
npx prisma validate
npx prisma migrate dev
npx prisma generate
```

### 4. Bootstrap Initial Admin
With `ADMIN_BOOTSTRAP_SECRET`, `DEFAULT_ADMIN_EMAIL`, and `DEFAULT_ADMIN_PASSWORD` set in `.env.local`, start the dev server (`npm run dev`) and send:

```bash
curl -X POST http://localhost:3000/api/admin/bootstrap \
  -H "x-bootstrap-secret: YOUR_BOOTSTRAP_SECRET"
```

---

## Verification & Quality Checks

```bash
# TypeScript check
npx tsc --noEmit

# ESLint check
npm run lint

# Prisma schema validation
npx prisma validate

# Production build (requires network access for Google Fonts and valid env URLs)
npm run build
```

---

## Deployment Preparation (Vercel)

1. Provision production PostgreSQL and run `npx prisma migrate deploy` against the production database.
2. Configure all required environment variables in Vercel Project Settings (using live Chapa keys and `CHAPA_WEBHOOK_SECRET`).
3. Configure Chapa webhook URL to `https://<your-domain>/api/payments/chapa/webhook`.
4. Ensure `next.config.ts` `images.remotePatterns` matches your Supabase Storage hostname (`*.supabase.co`).
5. Run `npm run build` in an environment with network access to verify static/dynamic route compilation before deploying.
