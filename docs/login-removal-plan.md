# Login, Sign-Up & WelcomeGate Removal Plan (`remove-login` Branch)

**Branch created:** `remove-login` (branched cleanly without modifying `main`).
**Status:** Stage 0 complete — waiting for your approval before deleting or modifying any code files.

---

## 1. Complete Audit of Login / Auth / Gate Artifacts Found

| Category | Exact Files & Symbols Found |
| :--- | :--- |
| **Welcome Gate / Pre-site Popup** | [src/components/WelcomeGate.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/WelcomeGate.tsx), [src/config/gate.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/config/gate.ts) (`GATE_ENABLED`, `GATE_REQUIRED`, `GATE_STORAGE_KEY = 'sutravia_welcome_gate'`) |
| **Admin Login & Route Guard** | [src/components/AdminAuthGate.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdminAuthGate.tsx) (`/admin`, login/forgot/recovery views, Supabase API runtime setup), [src/pages/AdminDashboard.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/pages/AdminDashboard.tsx) |
| **Auth / Session Helpers** | [src/lib/auth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/auth.ts) (`resolveAuthContext`, `signInWithEmailPassword`, `requestPasswordRecovery`, `updateRecoveredPassword`, `signOutAccount`, `subscribeToAuthEvents`), [src/lib/adminData.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/adminData.ts), [src/lib/supabase.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/supabase.ts) (`auth: { persistSession: true, ... }`, `RUNTIME_STORAGE_KEY = 'sutravia_supabase_public_config'`) |
| **Routing / Footer Links** | [src/App.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/App.tsx) (`/admin` route guard, `gateOpen`, `visitor` state), [src/sections/ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx#L489-L494) (`Admin & API Setup` link) |
| **CAPTCHA Usage** | [src/components/TurnstileWidget.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/TurnstileWidget.tsx) — **KEEP:** used on Contact Form, Chatbot quote form, and AdvancePaymentModal (not login-only). |
| **Browser Storage Keys** | `localStorage`: `sutravia_welcome_gate`, `sutravia_supabase_public_config` (plus any legacy `sutravia_returning` or Supabase `sb-*-auth-token`).<br>`sessionStorage`: `sutravia_offer_end_ts` (15-min offer timer — **KEEP**), `sutravia_recent_lead_fp` / `sutravia_recent_whatsapp_enquiry_fp` (duplicate submit protection — **KEEP**). |
| **Privacy Policy Text** | [src/components/PrivacyPolicy.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/PrivacyPolicy.tsx#L102-L122) still mentions *"When you sign up, sign in..."* and admin access. |
| **Firebase** | Already absent from code and `package.json` (0 Firebase references left). |
| **CSS / Assets** | No CSS classes or media assets belong exclusively to login/WelcomeGate (`.hero-heading`, `.contact-btn`, `.sutravia-gradient`, and `Logo` are shared across Hero, Pricing, Chatbot, and Footer). |

---

## 2. Files to DELETE (After Your Approval)

| File | Reason |
| :--- | :--- |
| [src/components/WelcomeGate.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/WelcomeGate.tsx) | Removes the startup visitor gate popup so visitors land directly on the home page. |
| [src/config/gate.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/config/gate.ts) | Removes gate configuration and `sutravia_welcome_gate` storage reader/writer (`COUNTRIES` moves cleanly into `src/data/site.ts`). |
| [src/components/AdminAuthGate.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdminAuthGate.tsx) | Removes login, password recovery, and `/admin` protected route guard. |
| [src/pages/AdminDashboard.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/pages/AdminDashboard.tsx) | Removes authenticated admin portal UI. |
| [src/lib/auth.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/auth.ts) | Removes all Supabase sign-in, password reset, logout, and session context code. |
| [src/lib/adminData.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/adminData.ts) | Removes authenticated admin CRUD & private Storage upload helpers. |
| [src/lib/supabase.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/supabase.ts) *(see Dependency Decision below)* | Removes Supabase client & `VITE_SUPABASE_*` / `sutravia_supabase_public_config` if removing `@supabase/supabase-js` completely. |
| [docs/supabase-setup.md](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/docs/supabase-setup.md), [supabase/migrations/001_sutravia_full_schema.sql](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/supabase/migrations/001_sutravia_full_schema.sql) *(optional)* | SQL schema & setup docs for Supabase `admin_profiles`/auth/tables (confirm whether to remove or archive). |

---

## 3. Exact Files to EDIT

1. **[src/App.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/App.tsx)**
   - Remove `WelcomeGate`, `AdminAuthGate`, `gateOpen`, `visitor` state, and `handleGateComplete`.
   - Start `useOfferTimer(true)` immediately on landing so the 15-minute launch discount countdown runs cleanly without needing a gate dismissal.
   - Add one-time startup cleanup in `useEffect` removing stale keys (`sutravia_welcome_gate`, `sutravia_returning`, `sutravia_supabase_public_config`, and any `sb-*-auth-token` keys) from `localStorage`.
   - Replace `/admin` route handling with a fixed internal redirect: visiting `/login`, `/signup`, `/welcome`, `/signin`, `/register`, `/auth*`, or `/admin*` immediately resets URL to `import.meta.env.BASE_URL` (`'/'`) using `window.history.replaceState` (no open redirects from query strings).
2. **[src/data/site.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/data/site.ts)**
   - Export `COUNTRIES` (`+91` India, `+1` USA) here so `ContactFooterSection.tsx` stays working after `src/config/gate.ts` is deleted.
3. **[src/sections/ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx)**
   - Import `COUNTRIES` from `../data/site`.
   - Remove the `Admin & API Setup` link from the footer bottom bar and remove unused `prefillVisitor` gate logic while keeping all Contact Form fields, validation, pricing breakdown, Turnstile, and WhatsApp/n8n submission identical.
4. **[src/components/AdvancePaymentModal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdvancePaymentModal.tsx)**
   - Remove `visitor` prop & `submitBookingToSupabase` call (which silently skipped when `visitor` came from `WelcomeGate`). Booking clicks continue opening the confirmation modal cleanly, launching `advancePaymentLink` if set, or scrolling straight to `#contact` with the selected plan and advance banner so the visitor enters their Name/Email/Phone directly there.
5. **[src/components/ChatbotWidget.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/ChatbotWidget.tsx)**
   - Remove unused `visitorName` prop (bot greets visitors warmly without requiring gate login).
6. **[src/components/PrivacyPolicy.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/PrivacyPolicy.tsx)**
   - Update wording from *"When you sign up, sign in..."* / *"admin access"* to reflect public enquiry-only data collection.
7. **[src/lib/leads.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/lib/leads.ts)**
   - Remove Supabase auth/database dependencies (`submitBookingToSupabase`, `logChatbotConversation`, `getSupabaseOrNull`) so Chatbot lead capture uses Express `/api/leads` directly (consistent with Contact Form using `/api/enquiries/whatsapp`).
8. **Environment, Build & Static SPA Routing**
   - [public/404.html](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/404.html) (new): Static GitHub Pages fallback that redirects unknown/old deep links (`/login`, `/signup`, `/welcome`, `/admin`) cleanly to the site root without open-redirect vulnerabilities.
   - [src/vite-env.d.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/vite-env.d.ts), [.env.example](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.env.example), local `.env`: Remove `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_ANON_KEY`.
   - [vite.config.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vite.config.ts), [public/_headers](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/public/_headers), [vercel.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/vercel.json): Remove `vendor-supabase` chunk split and `https://*.supabase.co` / `wss://*.supabase.co` from frontend CSP `connect-src`/`img-src`.

---

## 4. What Must STAY Untouched
- **Hero Section** (`HeroSection`, fixed **Contact Me** button + fixed **Chatbot** button)
- **All Portfolio Sections** (`Marquee`, `About`, `Services`, `Projects`, `Ads`, `Pricing` + 15-min `OfferTimer`, `Reviews`)
- **Contact Form & Footer** (`#contact` form + validation + Turnstile + `/api/enquiries/whatsapp` n8n integration + `PrivacyPolicy` modal)
- **Booking Confirmation Modal** (`AdvancePaymentModal`) and **Chatbot Widget** (`ChatbotWidget` + `chatbotKB`)
- **Express Backend Security Foundation** (`server/` Helmet, CORS, rate limiting, Turnstile, `pino` redaction, `/api/enquiries/whatsapp`, `/api/leads`)

---

## 5. Dependencies to Uninstall
- `npm uninstall @supabase/supabase-js` in repo root (`package.json` & `package-lock.json`).
  - *(Note: `lucide-react`, `framer-motion`, `react`, `react-dom` are all actively used by the remaining public portfolio and stay.)*

---

## 6. Hidden Risks & Feature Dependencies Caught
1. **`COUNTRIES` constant in `src/config/gate.ts`:** [ContactFooterSection.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/sections/ContactFooterSection.tsx#L17) currently imports `COUNTRIES` from `../config/gate`. Deleting `gate.ts` without moving `COUNTRIES` to `src/data/site.ts` would break the Contact Form build.
2. **`AdvancePaymentModal` visitor dependency:** [AdvancePaymentModal.tsx](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/src/components/AdvancePaymentModal.tsx#L143-L164) previously checked `if (visitor?.email)` populated by `WelcomeGate`. Removing `WelcomeGate` makes `visitor` always empty — so we preserve `onBookedWithoutLink` scrolling cleanly to `#contact` with the selected plan banner where the customer fills their details directly.
3. **`useOfferTimer(!gateOpen)`:** Previously paused while `WelcomeGate` was open; switching to `useOfferTimer(true)` starts the timer cleanly upon home page load.
4. **GitHub Pages `base` path:** [deploy.yml](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/.github/workflows/deploy.yml#L34) builds with `--base=/<repo>/`. Redirect logic in `App.tsx` and `public/404.html` must derive the home URL from `import.meta.env.BASE_URL` / static relative path so redirects work both at `/` (Vercel/localhost) and `/sutravia-portfolio/` (GitHub Pages).

---

## 7. Real User Data Check & Decision Needed From You
- **Supabase (`gqrkryflevehwdhvbqhh.supabase.co`):** Our earlier live probe returned `PGRST205` across all 10 tables, meaning those tables were not created in your Supabase database yet. **However**, if you manually created any user under **Supabase Dashboard → Authentication → Users**, or inserted rows in an earlier Firebase project (during pre-refactor phases):
  - **We will NOT delete remote user data automatically.**
  - Review and export/delete any test users manually inside **Supabase Dashboard → Authentication → Users** (and old **Firebase Console → Authentication / Firestore** if ever created), and revoke/delete unused API keys if you no longer use that project.
- **Browser `localStorage`:** Stage 1 will automatically purge old `sutravia_welcome_gate`, `sutravia_returning`, `sutravia_supabase_public_config`, and Supabase auth token keys on load for returning browsers.

---

**Reply `"approve"` (and confirm if you want `@supabase/supabase-js` & `supabase/` completely removed too) and I will execute Stage 1 (Removal) and Stage 2 (Verify) on branch `remove-login`.**
