# Frontend Security Inventory (`sutravia-portfolio`) — Stage 0

Generated via read-only inspection of `index.html`, `vite.config.ts`, and `src/`.

---

## 1. Forms, Popups & Interactive Data Capture

| Component / File | Trigger & Purpose | Input Fields & Client Validation | Submission Target |
| :--- | :--- | :--- | :--- |
| **Lead Popup (`WelcomeGate`)**<br>[WelcomeGate.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/WelcomeGate.tsx) & [gate.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/config/gate.ts) | Opens on initial load (`GATE_ENABLED = true`, `GATE_REQUIRED = true`, `GATE_REMEMBER_DAYS = 30`). Collects visitor enquiry details and unlocks site timer/prefill. | - `name` (`#gate-name`, text, min 2, max 80)<br>- `email` (`#gate-email`, email regex, max 150)<br>- `country` (`IN +91` / `US +1` select)<br>- `phoneDigits` (`#gate-phone`, `IN: /^[6-9]\d{9}$/`, `US: /^\d{10}$/`)<br>- `consent` (`#gate-consent`, required checkbox)<br>- `honeypot` (`#gate-website`, `sr-only`, hidden `tabIndex={-1}`) | `submitLead(..., source: 'welcome-gate')` -> `POST /api/leads` ([leads.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/leads.ts)) + saves `{ name, email, phone, ts }` to `localStorage`. |
| **Contact Form (`ContactFooterSection`)**<br>[ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx) | Footer section (`#contact`). Captures general project enquiries & selected pricing plan context. | - `name` (`#contact-name`, non-empty)<br>- `email` (`#contact-email`, regex)<br>- `phone` (`#contact-phone`, optional)<br>- `service` (`#contact-service` select from `SERVICE_PILLARS`)<br>- `message` (`#contact-message`, min 10 chars)<br>- `website` (`#contact-website`, hidden honeypot) | `submitLead(..., source: 'contact-form')` -> `POST /api/leads`. Also triggers `mailto:` and `https://wa.me/...` links. |
| **Booking Confirmation Dialog (`AdvancePaymentModal`)**<br>[AdvancePaymentModal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdvancePaymentModal.tsx) | Opens when clicking `Book [Plan]` or `Add 10 videos` on Pricing/Ads cards. | - `agreed` (40% advance terms checkbox)<br>- Uses `visitor` prefill + pricing plan metadata (`plan`, `price`, `advance`, `balance`, `paymentSummary`) | `startAdvancePayment` ([payments.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/payments.ts)) + `submitLead(..., source: 'book-button')` -> `POST /api/leads`. |
| **Chatbot Lead Flow (`ChatbotWidget`)**<br>[ChatbotWidget.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/ChatbotWidget.tsx) | Floating bottom-right chat dialog (`Sutravia Assistant`). | - Single text input (`input`), quick-reply chips (`QUICK_REPLY_CHIPS`). Multi-turn state collects `name` (`awaiting-name`) and `contact` (`awaiting-contact`). | `submitLead(..., source: 'chatbot')` -> `POST /api/leads`. Optionally posts chat transcript to `VITE_CHAT_API_URL`. |
| **Legacy Admin Portal (`AdminPortal`)**<br>[AdminPortal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdminPortal.tsx) | Lazy-loaded at `/admin` / `#/admin` via footer `Admin` link (`onOpenAdmin`). | - Login, TOTP, Passkey, Recovery Code, Password Reset/Change, Projects CRUD, Blogs CRUD (`dangerouslySetInnerHTML`), Leads CSV/Delete, Settings. | `/api/admin/*` endpoints on existing Express+SQLite `/server`. *(Note: Per Stack Decisions, this version removes admin panel & relies on Supabase Dashboard + MFA.)* |
| **Published Blogs (`BlogsSection`)**<br>[BlogsSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/BlogsSection.tsx) | Section rendered dynamically if `/api/blogs` returns posts. | None (read-only render using `DOMPurify.sanitize` + `dangerouslySetInnerHTML`). | `GET /api/blogs`. |

---

## 2. External Services, APIs & Third-Party Scripts / Fonts

- **Google Fonts (`index.html`):**
  - Preconnects to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`crossorigin`).
  - Loads stylesheet `https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700;800;900&display=swap`.
- **Cloudflare Turnstile Script:**
  - Currently injected *only* inside [AdminPortal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdminPortal.tsx) (`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` using `VITE_TURNSTILE_SITE_KEY`).
  - **Gap for Stage 4:** Public lead forms (`WelcomeGate`, `ContactFooterSection`) do not render a Turnstile widget or send `captchaToken` yet.
- **Backend API Endpoints Called by Frontend (`src/lib/api.ts`, `src/lib/leads.ts`):**
  - `GET /api/csrf-token` (before state-changing requests via `apiFetch`)
  - `POST /api/leads` (silently falls back to console log when offline/static without backend)
  - `GET /api/blogs` (`BlogsSection.tsx`)
  - `/api/admin/*` (`AdminPortal.tsx` only)
  - Dev proxy in `vite.config.ts`: `/api` -> `http://127.0.0.1:4000` (needs `VITE_API_BASE_URL` support in Stage 4 for static frontend -> Render backend cross-origin requests).
- **Optional External Chatbot API:**
  - `import.meta.env.VITE_CHAT_API_URL` (`POST`, JSON `{ messages }`) in `ChatbotWidget.tsx`.
- **Third-Party Images & Outbound Links (`site.ts`, `projects.ts`):**
  - Images: `https://shrug-person-78902957.figma.site/_components/v2/...` (4 PNGs in `AboutSection`).
  - Outbound links: `https://wa.me/...`, `https://instagram.com/sutravia`, `https://linkedin.com/company/sutravia`, `https://youtube.com/@sutravia`, `https://sitovra.com/`, `https://lunelle-luxury-salon.netlify.app/`, `https://royalrestaurent7.netlify.app/`.

---

## 3. Browser Storage & Cookies

| Mechanism | Key | Source File | Data Stored & Security Note |
| :--- | :--- | :--- | :--- |
| **`localStorage`** | `sutravia_welcome_gate` | [gate.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/config/gate.ts) | Stores `{ name, email, phone, ts }` for `30` days (`GATE_REMEMBER_DAYS`). **Note:** Persists visitor PII in browser storage cleanly isolated from auth tokens. |
| **`sessionStorage`** | `sutravia_offer_end_ts` | [useOfferTimer.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/hooks/useOfferTimer.ts) | Stores epoch ms expiry timestamp for the 15-minute discount countdown. |
| **`document.cookie`** | `sutravia_csrf` | [api.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/api.ts) | Double-submit CSRF cookie read from same-origin server (`/api/csrf-token`). (`AdminPortal` uses `HttpOnly` auth cookies.) |

---

## 4. Old Visitor Sign-Up / Sign-In (`WelcomeGate`) & Legacy Server/Admin Code

- **Visitor Sign-Up / Sign-In (`WelcomeGate`):** Previously migrated to a lead-capture-only dialog (`WelcomeGate.tsx` & `gate.ts`)—no password/Google/Apple sign-up exists in the UI. Cleanups remaining for Stage 4:
  - Add Cloudflare Turnstile widget (`VITE_TURNSTILE_SITE_KEY`) on `WelcomeGate` (and `ContactFooterSection`).
  - Call `GET /health` when `WelcomeGate` opens to wake a sleeping Render free-tier backend.
  - Replace hardcoded fallback `'lead@enquiry.sutravia.in'` / offline silent swallow in `leads.ts` with proper error surfacing (`429`, timeout, server error) while honoring non-empty `email` / optional `phone`.
- **Legacy `/admin` & SQLite `/server` Code Notice:**
  - The workspace currently contains an earlier Express + SQLite `/server` implementation (`server/db/database.ts`, `server/routes/admin.ts`, `server/routes/public.ts`, etc.), `src/components/AdminPortal.tsx`, and `src/sections/BlogsSection.tsx` (`dangerouslySetInnerHTML`).
  - Under **Global Rules** ("No destructive actions without asking") and **Stack Decisions** ("Backend in `/server` (Express + TypeScript)... Database: Supabase Postgres... dedicated least-privilege Postgres role `app_backend`... No visitor accounts... No admin panel in this version"), replacing the old SQLite `/server` & removing `/admin` / `BlogsSection` (`dangerouslySetInnerHTML`) from client routing requires your approval before Stage 1 begins.

---

## 5. Short Backend & Deployment Plan (Stages 1–6)

1. **Stage 1 — Backend Foundation (`/server`):**
   - Structure `/server` cleanly with `config/`, `middleware/`, `routes/`, `schemas/`, `services/`, `tests/`, pinned dependencies (`express`, `helmet`, `cors`, `express-rate-limit`, `pg`, `zod`, `pino`, `libphonenumber-js`, `eslint`), and npm scripts (`dev`, `build`, `start`, `test`).
   - Strict startup Zod validation of `NODE_ENV`, `PORT`, `DATABASE_URL` (SSL-required Supabase Postgres URL for `app_backend`), `ALLOWED_ORIGINS` (strict allowlist, never `'*'`), `TURNSTILE_SECRET_KEY`, and `IP_HASH_SALT`.
   - Security middleware: `helmet`, `x-powered-by` disabled, `trust proxy = 1`, `10kb` JSON body limit, request timeout (`10s`), per-request `requestId`, `pino` logging with path redaction for `authorization`, cookies, emails, phone numbers, and password/token fields, strict CORS, JSON `404`, and generic `{ error, requestId }` error handler.
2. **Stage 2 — Supabase Postgres Database (STOP for approval):**
   - Versioned SQL migration in `/server/migrations/001_leads.sql`: `leads (id uuid primary key default gen_random_uuid(), name text, email text, phone text nullable, message text, source text, ip_hash text, created_at timestamptz, status text)`.
   - Enable RLS with **zero policies** for `anon`/`authenticated`; grant **only `INSERT` on `leads`** to least-privilege Postgres role `app_backend` (no superuser, no DDL, no `SELECT`/`UPDATE`/`DELETE`); enforce SSL connection. Provide exact SQL & manual Supabase dashboard instructions without putting any DB password in the repo.
3. **Stage 3 — Endpoints:**
   - `GET /health` (`{ status: 'ok' }`, no DB).
   - `GET /health/db` (trivial `SELECT 1` ping, lightly rate-limited, for uptime monitor keep-alive).
   - `POST /api/leads`: Zod `.strict()` schema (`name <= 100`, email `<= 254`, `message <= 2000`, optional phone validated via `libphonenumber-js`, optional `source`/`service`), trim/normalize, hidden honeypot check, Cloudflare Turnstile server-side verification, salted `HMAC-SHA-256` IP hash (`IP_HASH_SALT`), duplicate-submission detection, parameterized `pg` `INSERT`, generic success response, plus `express-rate-limit` (`5` per `15 min` per IP + per normalized email, global route limit, `429` + `Retry-After`).
4. **Stage 4 — Minimal Frontend Integration:**
   - Retire `/admin` (`AdminPortal.tsx`) and `dangerouslySetInnerHTML` (`BlogsSection.tsx`), keeping every public visual section identical.
   - Connect `WelcomeGate` + `ContactFooterSection` (plus `AdvancePaymentModal` & `ChatbotWidget`) to `VITE_API_BASE_URL` `POST /api/leads`, wake `GET /health` on popup/form interaction, add Turnstile widget + hidden honeypot, show `"Sending..."` state and clean `429`/timeout/error messages, and render all user-supplied strings strictly as plain text.
5. **Stage 5 — Verification & Security Tests:**
   - Vitest + Supertest suite covering strict Zod validation, `429` rate limits, Turnstile failure, honeypot trap, SQLi/XSS payload safety, disallowed CORS origin rejection, generic `{ error, requestId }` 500 error masking, log redaction (`grep`), Postgres `app_backend` inability to `SELECT`/`UPDATE`/`DELETE`, frontend build secret scan, `npm audit`, and `gitleaks`.
6. **Stage 6 — Render + Frontend Deployment Prep:**
   - Add `render.yaml`, complete env var ownership matrix, `.gitignore`, Dependabot, GitHub Actions CI (`test` + `gitleaks`), free-tier sleep + Supabase keep-alive documentation, and frontend hosting security headers (`CSP` Report-Only -> Enforce, `HSTS`, `nosniff`, `Referrer-Policy`, `frame-ancestors`) explaining why static GitHub Pages cannot set custom response headers.
