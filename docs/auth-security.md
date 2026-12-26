# Sutravia Portfolio — Authentication & Session Security Architecture (`OWASP ASVS L2/L3` + `NIST SP 800-63B`)

This document describes every password, authentication, MFA, session, brute-force, audit, and secret-hygiene control implemented for the single-admin architecture of `sutravia-portfolio`, maps each control to exact code locations, provides an **Incident Response Runbook**, lists the **Manual Configuration Checklist**, and candidly documents **Remaining Risks**.

---

## 1. Security Controls & Exact Code Locations

| Domain | Implemented Control | Exact File & Symbol |
| :--- | :--- | :--- |
| **A. Password Policy** | NIST SP 800-63B passphrase length (`14–128` chars), spaces/Unicode/paste allowed, no forced uppercase/symbol rules | [server/lib/passwordPolicy.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/lib/passwordPolicy.ts) (`validatePasswordPolicy`) |
| **A. Breach & Strength Check** | HaveIBeenPwned **k-anonymity API** (`SHA-1` 5-char hex prefix ONLY sent over HTTPS), `zxcvbn` score `>= 3`, common password blocklist, rejects name/email/domain/`sutravia` | [server/lib/passwordPolicy.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/lib/passwordPolicy.ts) (`checkHibpPwnedPassword`, `validatePasswordPolicy`) |
| **A. Change Password Flow** | Frontend `zxcvbn` guidance meter (`PassphraseStrengthMeter`); server validates policy, requires **current password re-auth + 5-min step-up MFA**, then calls Supabase Admin API over HTTPS (`updateUserById`) | [server/routes/admin.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/routes/admin.ts) (`POST /password/change`), [src/components/AdminPortal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdminPortal.tsx) |
| **B. Password Storage** | Managed storage exclusively in **Supabase Auth** (`auth.users`); zero password columns or password hashes in local SQLite (`admin_profile`) | [server/lib/supabaseAuth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/lib/supabaseAuth.ts), [server/db/database.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/db/database.ts) |
| **C. Mandatory MFA & AAL2** | Admin API refuses non-MFA (`aal1`) tokens (`403 MFA_REQUIRED`) and non-TOTP/WebAuthn/recovery AMR claims | [server/middleware/auth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/middleware/auth.ts) (`requireAdminFull`, `hasSatisfiedMfaClaims`) |
| **C. WebAuthn Passkeys** | FIDO2/WebAuthn Passkey registration & login/step-up (`@simplewebauthn/server` + `@simplewebauthn/browser`), userVerification `'required'` | [server/routes/admin.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/routes/admin.ts) (`/webauthn/register/*`, `/auth/webauthn/*`) |
| **C. TOTP & Recovery Codes** | Supabase TOTP MFA (`enroll`/`challenge`/`verify`); `8` single-use recovery codes generated once, shown once, stored as keyed HMAC-SHA-256 hashes, atomic consume + email alert | [server/routes/admin.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/routes/admin.ts) (`/auth/totp`, `/2fa/*`, `/mfa/recovery-codes`, `/auth/recovery`) |
| **D. Bot & Brute-Force Defence** | Cloudflare Turnstile server-side check (`TURNSTILE_SECRET_KEY`); progressive delays (`0–1300ms`) + temporary exponential cooldowns per IP & account (`5 -> 1m`, `10 -> 15m`, `20 -> 1h`, never permanent DoS lock) | [server/middleware/rateLimit.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/middleware/rateLimit.ts) (`checkAuthRateLimit`, `recordAuthFailure`), [server/lib/turnstile.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/lib/turnstile.ts) |
| **D. Anti-Enumeration & Alerts** | Identical error status (`401`), message (`"Email or password is incorrect."`), and equalized `>=200ms` timing on login & forgot-password; alerts emailed on `5+` fails, new device/country, password/MFA change, reset, recovery code use | [server/routes/admin.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/routes/admin.ts) (`ensureMinDuration`), [server/lib/alerts.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/lib/alerts.ts) (`sendSecurityAlert`) |
| **E. Sessions & Rotation** | `<= 15 min` access cookie, rotating refresh cookie with **reuse detection** (replay revokes whole family), `30 min` idle timeout, `12 h` absolute cap, `__Host-` prefix in HTTPS prod, `HttpOnly`, `Secure`, `SameSite=Strict`; Sign Out All Devices | [server/middleware/auth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/middleware/auth.ts) (`createSessionFamily`, `rotateRefreshSession`, `revokeAllSessionFamilies`) |
| **E. Step-Up Auth (5 min)** | Sensitive routes (password/MFA/recovery changes, deleting projects/blogs/leads, CSV export, settings) enforce fresh MFA within `5 min` | [server/middleware/auth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/middleware/auth.ts) (`requireStepUpMfa`) |
| **F. Password Reset** | Random 256-bit single-use token (`15 min` expiry) sent via `#resetToken=` URL fragment to verified `ADMIN_EMAIL` only; `3/hour` per IP & account; **requires MFA to complete**; revokes all sessions | [server/routes/admin.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/routes/admin.ts) (`/auth/forgot-password`, `/auth/reset-password`) |
| **G. Admin Hardening & Audit** | `ADMIN_USER_IDS` allowlist checked on every request; optional `ADMIN_ALLOWED_IPS` IP/CIDR allowlist on `/admin` & `/api/admin/*`; append-only SQLite `audit_logs` protected by `BEFORE UPDATE`/`BEFORE DELETE` SQLite triggers + secret redaction | [server/middleware/ipAllowlist.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/middleware/ipAllowlist.ts), [server/db/database.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/db/database.ts) (`recordAuditLog`, `redactSensitiveText`) |
| **H. Leak Prevention & CI** | No `localStorage` tokens; `#resetToken=` fragment stripped immediately from browser history; `Referrer-Policy: strict-origin-when-cross-origin`; `.gitleaks.toml`, `.pre-commit-config.yaml`, `.github/workflows/gitleaks.yml` | [index.html](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/index.html), [.gitleaks.toml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.gitleaks.toml), [.github/workflows/gitleaks.yml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.github/workflows/gitleaks.yml) |

### Approach & Limits Chosen for Password Validation
- Because Supabase Auth's Free/Pro tiers do not let custom webhooks inspect plaintext passwords on password changes with `zxcvbn` + domain/brand context words (`sutravia`, `pranjal`, `sutravia.in`) + HIBP before hashing, our backend endpoints (`/api/admin/password/change` and `/api/admin/auth/reset-password`) act as an authoritative server-side gate before invoking `supabase.auth.admin.updateUserById()` over HTTPS (`SUPABASE_SERVICE_ROLE_KEY`).
- **Limit:** Passwords changed directly inside the Supabase web dashboard bypass our Express route hook and are subject only to Supabase's built-in HIBP / min-length settings. Always change your password via `/admin` (or run `npm run admin:setup`).

---

## 2. Incident Response Runbook (If Any Credential Leaks)

Execute these rotations **in this exact order** if you suspect compromise or accidental exposure of `.env`, tokens, or admin credentials:

1. **Block Access Immediately:**
   - Temporarily set `ADMIN_ALLOWED_IPS` to your current trusted IP in hosting environment variables, or stop `/api/admin/*` traffic.
2. **Revoke Active Sessions & Rotate Server Signing Keys:**
   - Generate a brand-new `SESSION_SECRET` (`openssl rand -hex 64`) and update your host environment variables; restart the Node server. (Every existing `session_families` cookie signature and recovery-code HMAC immediately becomes invalid.)
3. **Rotate Supabase Keys & Admin Password:**
   - In **Supabase Dashboard -> Project Settings -> API**, rotate the `service_role` secret and update `SUPABASE_SERVICE_ROLE_KEY`.
   - In **Supabase Dashboard -> Authentication -> Users**, click **Sign out user** on your admin UUID, then sign into `/admin` (or use `npm run admin:setup`) to set a fresh 14+ char passphrase.
4. **Rotate MFA Factors & Recovery Codes:**
   - Inside `/admin -> Security & MFA`, rotate your **Authenticator App (TOTP)** secret, remove untrusted **WebAuthn Passkeys**, and regenerate **Single-Use Recovery Codes**.
5. **Rotate Auxiliary API Secrets:**
   - Rotate Cloudflare `TURNSTILE_SECRET_KEY` and Resend `RESEND_API_KEY`.
6. **Clean & Audit Git History (If Committed):**
   - Run `gitleaks detect --config=.gitleaks.toml` and purge leaked commits via `git filter-repo` if any secret touched Git. Review `audit_logs` in `/admin` for suspicious `request_id` or `ip_hash` entries.

---

## 3. Manual Configuration Checklist (Before Production Launch)

Complete these steps directly inside your external dashboards:

### Supabase Dashboard
1. **Disable Public Sign-ups:** Authentication -> Providers / User Signups -> turn **OFF** "Allow new users to sign up" (after creating your single owner account).
2. **Enable Leaked Password Protection & Min Length:** Authentication -> Attack Protection / Password Settings -> set minimum password length to `14` and enable **Prevent use of leaked passwords (HaveIBeenPwned)** (available on Pro+ plans; our Express server also enforces HIBP regardless of Supabase tier).
3. **Enable MFA (TOTP):** Authentication -> Multi-Factor Authentication -> enable **TOTP App Authenticator**.
4. **Session & JWT Lifetime:** Authentication -> Sessions -> set JWT expiry `<= 900s` (`15 min`), enable **Refresh token reuse detection**, and set inactivity timeout `30 min` / single session per user or `12 h` time-box.
5. **Redirect URL Allowlist:** Authentication -> URL Configuration -> set Site URL to `https://your-live-domain.com` and Redirect URLs to `https://your-live-domain.com/admin` only (no `*` wildcards).
6. **Copy Secrets to Host Env:** Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only — NEVER prefix with `VITE_`), and `ADMIN_USER_IDS=<your-admin-uuid>`.

### Cloudflare / Turnstile & Hosting
7. **Cloudflare Turnstile:** Create a widget for your exact hostname and set `VITE_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`.
8. **HTTPS & Origin Policy:** Deploy `/dist` + `/dist-server` behind TLS HTTPS (`NODE_ENV=production`, `FORCE_HTTPS=true`, `ALLOWED_ORIGIN=https://your-live-domain.com`). Only over HTTPS with `FORCE_HTTPS=true` are `__Host-sutravia_access` / `__Host-sutravia_refresh` cookie prefixes and HSTS active.
9. **Optional Network Restricting:** To restrict `/admin` strictly to your static VPN/home/office IP, set `ADMIN_ALLOWED_IPS=203.0.113.10/32` (leave blank to allow login from anywhere with MFA + Turnstile).
10. **Pre-commit Hook Locally:** Install `pre-commit` (`pip install pre-commit && pre-commit install`) so `.pre-commit-config.yaml` + `.gitleaks.toml` scans every local commit automatically.

### Email & Domain DNS (Resend / Transactional Alerts & Reset Emails)
11. **RESEND_API_KEY & Sender Address:** Set `RESEND_API_KEY`, `SECURITY_ALERT_FROM_EMAIL`, and `SECURITY_ALERT_TO_EMAIL`.
12. **Configure DNS Authentication (SPF / DKIM / DMARC):**
    - Add **SPF** TXT record authorizing your email sender (`v=spf1 include:... ~all`).
    - Add **DKIM** CNAME/TXT records generated by Resend for your domain.
    - Add **DMARC** TXT record on `_dmarc.yourdomain.com` (`v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com`, moving to `p=reject` once verified).

---

## 4. Honest List of Remaining Risks

1. **Email Provider Fallback in Unconfigured Dev Mode:** Security alert notifications (`RESEND_API_KEY`) and outbound password-reset delivery fall back silently without sending real emails until `RESEND_API_KEY` + verified domain DNS (`SPF`/`DKIM`/`DMARC`) are configured in production.
2. **Supabase Plan Features for Server-Side Dashboard Changes:** While our `/admin` routes strictly enforce `14+` chars, HIBP k-anonymity, `zxcvbn >= 3`, and personal/domain checks, changing the password *directly inside the Supabase web console* relies on your Supabase tier's password settings.
3. **Single SQLite Database Backup & Physical Disk Security:** Operational tables (`projects`, `blogs`, `leads`, `webauthn_credentials`, `session_families`, `audit_logs`) reside in SQLite (`server/data/portfolio.db`). Ensure host disk encryption and restricted OS file permissions (`0600`), and store encrypted backups off-box.
4. **Trust Proxy Accuracy (`X-Forwarded-For`):** `app.set('trust proxy', 1)` trusts the immediate reverse proxy's `X-Forwarded-For` header. Ensure direct port `4000` is firewalled behind your reverse proxy/Cloudflare so external clients cannot spoof `X-Forwarded-For` directly to the Node port.
5. **External CDN Assets in CSP:** Portfolio showcase media currently loads images from existing public domains (`motionsites.ai`, `shrug-person-78902957.figma.site`, `images.higgs.ai`). Self-hosting static showcase assets eliminates third-party `img-src` exposure.
6. **Gitleaks Binary in Local Shell:** `.pre-commit-config.yaml` and `.github/workflows/gitleaks.yml` run `gitleaks` in GitHub Actions and via `pre-commit` once installed locally; developers who do not install `pre-commit` locally rely on the CI workflow check on push/PR.
