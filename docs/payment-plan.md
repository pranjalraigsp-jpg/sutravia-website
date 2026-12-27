# Sutravia Payment Flow Architecture & Implementation Plan (Stage 0)

**Status:** Stage 0 complete (read-only audit). Waiting for your approval and 3 setup inputs before Stage 1 (Database).

---

## 1. Current State Inspection

### Frontend Pricing & Payment Buttons
- **[src/data/pricing.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/data/pricing.ts):**
  - `PRICING_PLANS`: `basic` (`₹8,099` / `₹8,999`), `standard` (`₹13,499` / `₹14,999`), `premium` (`₹17,999` / `₹19,999`).
  - `PRICING_ADDON`: `ugc-cgi-addon` (`₹1,500` / `₹2,000`).
  - `CUSTOM_AUTOMATION_ADDON`: `custom-ai-automation-addon` (quote-based, no fixed price).
  - `ADVANCE_PERCENT = 40` (40% advance, 60% on completion). Optional `advancePaymentLink` fields exist (`undefined`).
- **[src/sections/PricingSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/PricingSection.tsx):**
  - Plan buttons (`Book Basic`, `Book Standard`, `Book Premium`) and `Add 10 videos` call `onBookItem(option)` -> opens `AdvancePaymentModal`.
  - `Get a Quote` calls `onSelectQuote()` -> scrolls to `#contact`.
- **[src/components/AdvancePaymentModal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdvancePaymentModal.tsx) & [src/lib/payments.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/payments.ts):**
  - `startAdvancePayment()` currently only checks for an optional external `paymentLink` (`window.open`) or logs `[Sutravia Advance Payment Initiated]` and scrolls down to `#contact`.
  - **No Razorpay SDK, `checkout.js` script, keys, order endpoint, or payment webhook exist anywhere today.**
- **Booking & Enquiry Forms Today:**
  - [src/sections/ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx) (`#contact`) posts enquiries to `/api/enquiries/whatsapp` (n8n webhook relay).
  - `supabase/migrations/001_sutravia_full_schema.sql` has an unapplied draft `bookings` table (`plan_name`, `total_price_inr`, `advance_amount_inr`) that was not executed in Supabase yet and lacks `services`, `service_slug`, `amount_paise`, `razorpay_order_id`, `razorpay_payment_id`, `paid_at`, `booking_ref`, `webhook_events`, and `ip_hash`.

### Backend (`/server`)
- [server/package.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/package.json): Express 5 + TypeScript + Zod + `pg` + `helmet` + `cors` + `express-rate-limit` + `libphonenumber-js` + `pino`.
- Currently exposes only `GET /health`, `GET /health/db`, `POST /api/leads`, and `POST /api/enquiries/whatsapp`. No `/api/bookings` or `/api/payments/*` endpoints exist yet.

---

## 2. Planned Architecture (Stages 1–5)

### Stage 1 — Database Schema & Least-Privilege Role (`server/migrations/002_payment_bookings.sql`)
- Enable RLS on every table (`anon` / `authenticated` get **zero** policies/access; access solely via least-privilege Postgres role `app_backend` with SSL enforced):
  1. **`public.services`**: `slug` (PK), `name`, `price_paise` (`integer > 0`), `currency` (`'INR'`), `active` (`boolean`), `created_at`, `updated_at`. Seeded strictly from your confirmed INR prices (**ONLY authoritative price source**).
  2. **`public.bookings`**: `id` (`uuid`), `booking_ref` (`text UNIQUE`, 16+ random unguessable chars e.g. `SUT-...` generated server-side), `service_slug` (FK -> `services.slug`), `amount_paise` (copied server-side from `services`), `currency` (`'INR'`), `name`, `email`, `phone` (optional E.164), `notes`, `ip_hash` (HMAC-SHA-256), `status` (`enum('pending_payment','paid','failed','cancelled','expired')`), `razorpay_order_id` (`unique`), `razorpay_payment_id` (`unique nullable`), `paid_at`, `created_at`, `updated_at`. Never stores card details.
  3. **`public.webhook_events`**: `event_id` (`text PRIMARY KEY`), `event_type`, `processed_at` for idempotency.
  - Retention policy documented in `SECURITY.md`: unpaid `pending_payment` bookings expire automatically after 24 hours.

### Stage 2 — Backend Endpoints (`/server`)
- Package: install official `razorpay` Node SDK (pinned version, audited).
- **Important Express middleware ordering (`server/src/app.ts`):** Mount `POST /api/webhooks/razorpay` with `express.raw({ type: 'application/json' })` **before** `express.json()` so HMAC-SHA-256 verification uses the exact raw bytes!
- Endpoints:
  - `POST /api/bookings` — Zod `.strict()`, honeypot check, Turnstile verified server-side, rate limit `5 / 15 min` per IP & email, allowlisted `service_slug` lookup in `public.services`, generates unguessable `booking_ref`, inserts `pending_payment`, returns `{ booking_ref, service_name, amount_paise, currency }`.
  - `POST /api/payments/order` — input `{ booking_ref }`, checks DB `bookings` row, idempotently creates or reuses one open Razorpay Order (`amount = booking.amount_paise`, `currency = 'INR'`, `receipt = booking_ref`, `notes = { booking_ref }`), stores `razorpay_order_id`, returns `{ order_id, amount, currency, key_id }`.
  - `POST /api/payments/verify` — verifies `HMAC-SHA256(order_id + '|' + payment_id, RAZORPAY_KEY_SECRET)` via `crypto.timingSafeEqual`, checks order belongs to booking, updates status cleanly (fast UX convenience; webhook remains authority).
  - `POST /api/webhooks/razorpay` — verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET` BEFORE `JSON.parse`, dedupes via `X-Razorpay-Event-Id` in `webhook_events`, verifies `amount` & `currency` match DB `bookings`, sets `paid` + `razorpay_payment_id` + `paid_at` on `payment.captured`/`order.paid` (or `failed` on `payment.failed`), triggers async Telegram alert (masked contact, never failing webhook HTTP 200), zero PII in logs.
  - `GET /api/bookings/:ref/status` — rate limited, validates `booking_ref` format, returns ONLY `{ status }` (or `{ status, paid_at }` without PII).

### Stage 3 — Frontend (`src/`)
- Dedicated Booking & Payment page/section route (`?service=<slug>`, plus `Book & Pay` triggers from `PricingSection`):
  - Validates `?service=<slug>` against known service slugs (ignores unknown values cleanly).
  - Calls `GET /health` when opened to wake sleeping free backend.
  - Booking form (no customer login required): `name`, `email`, `phone` (optional E.164), `service`, `notes`, Turnstile, honeypot, consent + Privacy Policy link.
  - Two clear paths:
    1. **Pay Now (Razorpay):** `POST /api/bookings` -> `POST /api/payments/order` -> dynamically load `https://checkout.razorpay.com/v1/checkout.js` only on this page -> open Checkout using server-returned `order_id`, `amount`, `key_id` -> on handler callback, `POST /api/payments/verify` then poll `GET /api/bookings/:ref/status` up to ~30s until `'paid'`. Shows `booking_ref` + **"Send details on WhatsApp"** button (`https://wa.me/<NUMBER>?text=...` encoded via `encodeURIComponent`, < 1500 chars, built from saved booking + payment ID).
    2. **Fill form / Enquire on WhatsApp:** direct `https://wa.me/<NUMBER>?text=...` button opening your WhatsApp chat directly with a short greeting (from single validated `VITE_WHATSAPP_NUMBER` env var).

### Planned CSP Changes ([public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers) & [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json))
Permit only Razorpay Checkout's documented origins cleanly:
- `script-src`: add `https://checkout.razorpay.com`
- `frame-src`: add `https://checkout.razorpay.com https://api.razorpay.com`
- `connect-src`: add `https://api.razorpay.com https://lumberjack.razorpay.com` (and backend origin)
- `img-src`: add `https://*.razorpay.com`

### Environment Variables Planned
- **Frontend (public only — `.env` / hosting):** `VITE_RAZORPAY_KEY_ID` (`rzp_test_...`), `VITE_WHATSAPP_NUMBER` (digits with country code), `VITE_API_BASE_URL`, `VITE_TURNSTILE_SITE_KEY`.
- **Backend (`/server` — Render secrets only, never committed):** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `DATABASE_URL` (`app_backend`), `TURNSTILE_SECRET_KEY`, `IP_HASH_SALT`, `ALLOWED_ORIGINS`.

### Key Risks & Mitigations
1. **Middleware order for webhook raw body:** Placing `express.json()` before `/api/webhooks/razorpay` breaks HMAC verification — must mount webhook route with `express.raw()` first.
2. **Webhook vs. Checkout timing race:** Razorpay Checkout handler may fire milliseconds before/after `payment.captured` webhook; polling `/status` + idempotent `verify` + webhook event deduplication handles both orders safely.
3. **Price tampering / OfferTimer mismatch:** Server `public.services` is the sole price authority; if advance (40%) vs full price is charged, `services` rows must explicitly match the INR amounts you confirm.
4. **CSP blocking Checkout OTP iframe:** Verified Razorpay docs require `checkout.razorpay.com` + `api.razorpay.com` in `frame-src`/`connect-src`/`script-src`.

---

## Stage 0 Questions Before Proceeding to Stage 1
Please share **only these 3 public/catalog items** (NEVER paste Razorpay Key Secret, Webhook Secret, service_role key, or DB password here — keep those for Render Dashboard later):
1. **WhatsApp Business number** (digits with country code, e.g. `91XXXXXXXXXX`).
2. **Razorpay TEST Key ID** (`rzp_test_...` public key ID).
3. **Services and exact INR prices** to charge at checkout (e.g. whether Razorpay collects the **40% advance** or **full amount** for `Basic`, `Standard`, `Premium`, `UGC & CGI Ads Add-on`, or custom packages).
