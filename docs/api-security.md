# Sutravia Portfolio — API Security, Environment & Deployment Guide

---

## 1. Backend API Endpoints

| Method & Path | Purpose | Security Controls |
| :--- | :--- | :--- |
| **`GET /health`** | Lightweight wakeup & Render health probe (`{ status: 'ok' }`). Touches no database. | Global rate limit (`120 / 15 min` per IP), Helmet, request ID, timeout. Called automatically by the frontend when `WelcomeGate` or `#contact` opens. |
| **`GET /health/db`** | Runs trivial `SELECT 1` against Supabase Postgres so an external uptime monitor prevents free-tier project pausing. | Dedicated rate limit (`30 / 5 min` per IP, `429` + `Retry-After`), SSL Postgres connection, masked `503` on failure. |
| **`POST /api/leads`** | Accepts public visitor lead / enquiry submissions. Returns `{ status: 'ok', message }`. | Zod `.strict()` schema, hidden honeypot (`website`), server-side Cloudflare Turnstile check, `5 / 15 min` IP + email rate limits (`429` + `Retry-After`), `5 min` duplicate detection (`409`), HMAC-SHA-256 salted `ip_hash`, parameterized `INSERT` via `app_backend` (`INSERT` only). |

---

## 2. Environment Variable Reference Table

| Variable | Purpose | Secret? | Where to Set |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Runtime mode (`development` / `production` / `test`). Enables production HSTS. | No | Render Dashboard (`production`), Local `server/.env` |
| `PORT` | HTTP listen port for Express server (`10000` on Render). | No | Render Dashboard (`render.yaml`), Local `server/.env` |
| `DATABASE_URL` | Least-privilege Postgres connection string (`app_backend` role, SSL required). | **Yes** | Render Dashboard (secret env), Local `server/.env` (never commit!) |
| `ALLOWED_ORIGINS` | Comma-separated allowlist of exact frontend origins (never `*`). | No | Render Dashboard, Local `server/.env` |
| `TURNSTILE_SECRET_KEY` | Private Cloudflare Turnstile key verified server-side. | **Yes** | Render Dashboard (secret env), Local `server/.env` |
| `IP_HASH_SALT` | Random `>= 32`-char secret used for HMAC-SHA-256 IP hashing (`ip_hash`). | **Yes** | Render Dashboard (auto-generated or secret env), Local `server/.env` |
| `VITE_API_BASE_URL` | Public HTTPS URL of the deployed Render backend (empty in local Vite proxy dev). | No | Frontend Host (Cloudflare Pages / Netlify / Vercel) |
| `VITE_TURNSTILE_SITE_KEY` | Public Cloudflare Turnstile widget site key rendered in browser forms. | No | Frontend Host + Local `.env` |
| `VITE_CHAT_API_URL` | Optional public endpoint for external chatbot LLM upgrades. | No | Frontend Host (optional) |

---

## 3. Free-Tier Behavior & Keep-Alive Monitoring

- **Render Free Web Service:** Sleeps automatically after ~15 minutes of zero inbound traffic. The first cold request takes roughly **45–60 seconds** to wake up.
  - **Mitigation in code:** `wakeBackendHealth()` fires `GET /health` quietly when `WelcomeGate` or `#contact` opens so the server wakes while the visitor types, and `submitLead()` uses a `20s` timeout + friendly message if cold boot runs long.
- **Supabase Free PostgreSQL:** Projects pause automatically after ~7 days of zero database activity.
  - **Mitigation:** Configure a free monitor (e.g., **UptimeRobot** or **cron-job.org**) to request `GET https://<YOUR-RENDER-URL>/health/db` once every **12–24 hours** (or every 15 minutes during business hours — well within the `30 / 5 min` endpoint limiter). Do **not** spam `/health/db` faster than once every 5 minutes if you want Render free hours to stretch efficiently.

---

## 4. Static Frontend Hosting & Security Headers

### Why GitHub Pages Cannot Be Used for Custom Security Headers
GitHub Pages serves static files over its CDN without letting repository owners set custom HTTP response headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`). HTML `<meta>` tags cannot enforce `frame-ancestors 'none'` or `HSTS`.

### Recommended Free Static Hosts + Report-Only -> Enforce CSP Rollout
Deploy the static frontend (`npm run build` -> `dist/`) to **Cloudflare Pages**, **Netlify**, or **Vercel**, which honor [public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers) and [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json):

1. **Step 1 (Verify URLs):** Replace `https://YOUR-RENDER-BACKEND.onrender.com` in [public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers) and [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json) with your exact Render HTTPS URL.
2. **Step 2 (Report-Only First):** Both configs ship with `Content-Security-Policy-Report-Only` so your live site logs browser CSP console violations without breaking assets (such as third-party images or fonts) on day one.
3. **Step 3 (Enforce):** After testing every section & form (`WelcomeGate`, `ContactFooterSection`, `ProjectsSection`, `AdsSection`, `ChatbotWidget`) with zero CSP errors in browser DevTools Console, rename `Content-Security-Policy-Report-Only` to `Content-Security-Policy` and redeploy.
