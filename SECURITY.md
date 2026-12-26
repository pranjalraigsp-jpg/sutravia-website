# Security Architecture, OWASP Mapping & Deployment Checklist (`sutravia-portfolio`)

This portfolio uses a **strictly split static-frontend + least-privilege backend** architecture:
- **Frontend (`src/`):** Static React/Vite application; captures enquiries only (no visitor accounts, no passwords, no admin panel, no `dangerouslySetInnerHTML`, zero privileged keys).
- **Backend (`server/`):** Express + TypeScript (`strict: true`) API deployed separately, connecting to Supabase PostgreSQL strictly as least-privilege role `app_backend` (`INSERT` only on `public.leads`).

---

## 1. Security Controls Mapped to Code

| Protection | Implementation & Exact Location |
| :--- | :--- |
| **Startup Env Validation (Fail Closed)** | [server/src/schemas/env.schema.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/schemas/env.schema.ts), [server/src/config/env.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/config/env.ts) (`parseAppConfig`) |
| **Security Headers & CORS Allowlist** | [server/src/middleware/security.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/security.ts) (`createHelmetMiddleware`, `createCorsMiddleware`), [public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers), [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json) |
| **Body Cap, Request Timeout & Trust Proxy** | [server/src/app.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/app.ts) (`10kb` JSON limit, `trust proxy = 1`, `x-powered-by` disabled), [server/src/middleware/timeout.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/timeout.ts) |
| **Request ID & PII/Secret Log Redaction** | [server/src/middleware/requestId.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/requestId.ts), [server/src/middleware/logger.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/logger.ts) (`REDACT_PATHS`) |
| **Generic Error Masking & JSON 404** | [server/src/middleware/errorHandler.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/errorHandler.ts) (`notFoundHandler`, `createErrorHandler`) |
| **Least-Privilege DB, RLS & Salted IP Hash** | [server/migrations/001_leads.sql](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/migrations/001_leads.sql), [server/src/services/db.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/services/db.ts) (SSL enforced), [server/src/services/leads.service.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/services/leads.service.ts) (`computeSaltedIpHash`) |
| **Strict Server Input & Phone Validation** | [server/src/schemas/lead.schema.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/schemas/lead.schema.ts) (`leadPayloadSchema` `.strict()`, `libphonenumber-js`) |
| **Anti-Bot (Turnstile + Honeypot + Duplicates)** | [server/src/services/turnstile.service.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/services/turnstile.service.ts), [server/src/routes/index.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/routes/index.ts), [TurnstileWidget.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/TurnstileWidget.tsx) |
| **Rate Limiting (`429` + `Retry-After`)** | [server/src/middleware/rateLimit.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/middleware/rateLimit.ts) (`global`, `healthDb`, `5/15m IP`, `5/15m email`) |
| **Plain-Text Frontend Rendering & No Secrets** | [ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx), [ChatbotWidget.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/ChatbotWidget.tsx), [leads.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/leads.ts), [whatsappEnquiry.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/whatsappEnquiry.ts) |
| **Secret Scanning, Audits & Dependabot** | [.gitleaks.toml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.gitleaks.toml), [.pre-commit-config.yaml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.pre-commit-config.yaml), [.github/workflows/gitleaks.yml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.github/workflows/gitleaks.yml), [.github/dependabot.yml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.github/dependabot.yml) |

---

## 2. OWASP Top 10 (2021) Mapping

1. **A01 Broken Access Control:** `leads` table enables RLS with zero `anon`/`authenticated` policies; backend role `app_backend` has column-scoped `INSERT` only (`NO SELECT/UPDATE/DELETE`); strict CORS allowlist (never `*`).
2. **A02 Cryptographic Failures:** Enforced HTTPS in deployment (`HSTS`), Postgres TLS (`ssl: { rejectUnauthorized: true }`), client IP addresses HMAC-SHA-256 hashed with server-only 32+ char `IP_HASH_SALT`.
3. **A03 Injection:** All Postgres queries use `pg` parameterized `$1..$6` placeholders (`INSERT INTO public.leads ...`); frontend renders all user strings strictly as plain text (zero `dangerouslySetInnerHTML`).
4. **A04 Insecure Design:** No visitor authentication/passwords or admin panel attack surface; Turnstile + honeypot + duplicate-submission window + IP/email rate limiting prevent spam/exhaustion.
5. **A05 Security Misconfiguration:** `x-powered-by` disabled, Helmet headers enabled, `10kb` JSON body cap, `10s` timeout, startup Zod fail-fast env check, CSP Report-Only -> Enforce configs for frontend hosting.
6. **A06 Vulnerable and Outdated Components:** Exact dependency pinning in [server/package.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/package.json), `npm audit` = `0 vulnerabilities`, and weekly Dependabot updates.
7. **A07 Identification & Authentication Failures:** Zero custom public visitor accounts; owner reads leads exclusively inside the Supabase Dashboard protected by hardware/TOTP MFA.
8. **A08 Software and Data Integrity Failures:** Strict Zod `.strict()` schema validation + `libphonenumber-js` phone validation + Turnstile token server verification; CI builds/tests verified before deploy.
9. **A09 Security Logging and Monitoring Failures:** `pino` emits structured JSON logs with `requestId` correlation while redacting `authorization`, `cookie`, `email`, `phone`, `password`, `token`, and `captchaToken`.
10. **A10 Server-Side Request Forgery (SSRF):** Server only makes outbound HTTPS calls to the fixed constant Cloudflare Turnstile verification URL (`challenges.cloudflare.com`), never user-provided URLs.

---

## 3. Manual Steps Checklist (Owner Actions Required)

1. **Secure Accounts With 2FA/MFA:** Enable TOTP / hardware key MFA on your **GitHub**, **Supabase**, **Render**, **Cloudflare**, **Frontend Host (Cloudflare Pages / Netlify / Vercel)**, and primary email accounts.
2. **Create `app_backend` Role & Run Migration in Supabase:**
   - In Supabase SQL Editor, run `CREATE ROLE app_backend WITH LOGIN PASSWORD '<STRONG_PASSWORD>' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;`
   - Run [server/migrations/001_leads.sql](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/migrations/001_leads.sql).
   - Confirm **Enforce SSL on incoming connections** is enabled under **Database Settings**.
3. **Configure Cloudflare Turnstile:** Create a Turnstile widget for your production frontend domain and note your public Site Key and private Secret Key.
4. **Configure Render Backend (`render.yaml`):**
   - Connect repo on Render (root directory `server`) or import [render.yaml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/render.yaml).
   - Set secret environment variables in Render Dashboard: `DATABASE_URL` (using `app_backend` credentials + `?sslmode=require`), `TURNSTILE_SECRET_KEY`, `IP_HASH_SALT` (64-char random hex), and `ALLOWED_ORIGINS` (`https://your-live-frontend-domain.com`).
5. **Deploy Static Frontend & Configure Headers:**
   - Deploy repo root (`npm run build` -> `dist/`) to Cloudflare Pages / Netlify / Vercel.
   - Set public build env vars: `VITE_API_BASE_URL` (your `https://...onrender.com` URL) and `VITE_TURNSTILE_SITE_KEY`.
   - Update the Render backend URL in [public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers) / [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json), verify zero CSP violations in DevTools, then switch `Content-Security-Policy-Report-Only` to `Content-Security-Policy`.
6. **Set Up Keep-Alive Monitor:** Add a free UptimeRobot / cron-job monitor calling `GET https://<YOUR-RENDER-URL>/health/db` once daily (or every 15 minutes during active hours) so the free Supabase project does not pause from 7-day inactivity.
7. **Install Local Pre-commit Hook:** Run `pip install pre-commit && pre-commit install` locally so `.pre-commit-config.yaml` + `.gitleaks.toml` scans commits before they reach GitHub.

---

## 4. Honest List of Remaining Risks

1. **In-Memory Rate Limiter & Duplicate Cache on Single Render Instance:** `express-rate-limit` and duplicate lead detection live in Node memory. On Render's single free instance they protect consistently while awake, but counters reset whenever Render sleeps or restarts (upgrading later to Upstash Redis would make limits persistent across restarts).
2. **Cold-Start Delays on Render Free Tier:** First request after idle may take ~45–60 seconds; if a visitor clicks submit within ~1 second of opening the site while the backend is still cold, the first request may hit the `20s` client timeout requiring a retry.
3. **Database Privilege Integration Proof Requires Live Supabase Credentials:** Automated Vitest tests verify the exact SQL grants/policies in `001_leads.sql` and parameterized queries cleanly, while live Postgres execution error `permission denied for table leads` for `app_backend` on `SELECT`/`UPDATE`/`DELETE` should be smoke-tested once in Supabase SQL Editor after creating your `app_backend` password (`SET ROLE app_backend; SELECT * FROM public.leads;` -> verify error, then `RESET ROLE;`).
4. **CSP Report-Only Initial Mode:** Shipping CSP initially as `Content-Security-Policy-Report-Only` intentionally avoids breaking legitimate assets on initial deploy, meaning XSS inline script blocking is not enforced until you switch the header to `Content-Security-Policy` after checking console reports.
5. **`sessionStorage` Offer Timer & Duplicate Guards:** [useOfferTimer.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/hooks/useOfferTimer.ts), [leads.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/leads.ts), and [whatsappEnquiry.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/whatsappEnquiry.ts) use temporary `sessionStorage` keys (`sutravia_offer_end_ts` and SHA/fingerprint duplicate checks) strictly in browser session memory—zero passwords, auth tokens, or persistent tracking cookies exist on the frontend.
