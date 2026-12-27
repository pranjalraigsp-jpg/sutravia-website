# Sutravia Portfolio

Dark-theme landing page for **Sutravia** — Website Development, AI Automation & AI Agents, and AI UGC & CGI Ad Creation.

Built with React 18, TypeScript, Tailwind CSS 3, Framer Motion, Lucide React, and Vite.

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

## Where to Customize Content & Assets

- **Logo & Founder Photo Files**
  - Logo file: `public/assets/sutravia-logo.png`
  - Founder photo file: `public/assets/pranjal_photo_natural_hair_transparent.png`
  - Favicons (cropped from the logo icon): `public/favicon-32x32.png` and `public/apple-touch-icon.png`
  - Logo component (cropped icon variant for dark `#0C0C0C` backgrounds + full text lockup for footer): `src/components/Logo.tsx`
  - Hero portrait component (floating animation, 6° cursor parallax tilt, radial purple/magenta glow, and bottom fade mask): `src/components/HeroPortrait.tsx`

- **Hero, About & Review Stats**
  - `src/data/stats.ts` — Update `STATS` (`clientsCount`, `worksCount`, `experienceYears`, `ratingAverage`) to keep the Hero bottom-bar stats (`20+ Clients`, `20+ Works`, `1 Year Experience`), About stat chips, and Reviews header summary in sync.

- **Brand, Founder Name, Contact Details & Services**
  - `src/data/site.ts` — Search for `TODO:` comments to update:
    - Founder surname (if needed)
    - Business email (`SITE.contact.email`)
    - Social links (`SITE.contact.socials`)
  - Private WhatsApp recipient credentials are stored strictly server-side (`server/.env` / Render environment variables) and n8n environment variables — never in frontend code.

- **Marquee Showcase Tiles & Optional Images**
  - `src/data/marquee.ts` — Edit `MARQUEE_TILES` (tags, titles, gradient accents, and optional `image` paths).
  - Drop `.webp` images into `public/marquee/` (`website-1.webp`, `ai-agent-1.webp`, `cgi-ad-1.webp`, `automation-1.webp`, plus optional `-2` / `-3` variants) to automatically fill tiles behind the dark gradient overlay; missing image files safely fall back to the gradient placeholder.

- **Projects (Live Websites, Videos & Posters)**
  - `src/data/projects.ts` — Each project object uses `slug`, `number`, `category` (`'Web' | 'Concept' | 'AI' | 'Creative'`), `name`, `url`, `description`, `video: { mp4, webm }`, and `poster`.
  - **Add a new project:** Append a new object to `PROJECTS` in `src/data/projects.ts` (the sticky-stacking scale calculation automatically adapts to `PROJECTS.length`) and place `/public/videos/<slug>.mp4`, `/public/videos/<slug>.webm`, and `/public/videos/<slug>.jpg`.
  - **Replace a video or poster:** Overwrite `/public/videos/<slug>.mp4`, `/public/videos/<slug>.webm`, or `/public/videos/<slug>.jpg` directly, or update the `video` / `poster` paths on that project item.
  - **Change a link:** Update the `url` property on the project in `src/data/projects.ts` (used by both the browser-frame card and the `"Live Project"` button).
  - **Re-record previews automatically:** Run `npm run record:previews` (`scripts/record-previews.mjs`), which opens each URL in `src/data/projects.ts` at `1440x900`, captures a top-of-page `.jpg` poster, records a smooth ~13s scroll-through, and encodes silent `1280x800` `.mp4` and `.webm` files under 3 MB into `public/videos/`.

- **UGC & CGI Ad Videos and AI Agents & Automation Videos**
  - `src/data/ads.ts` — Controls both groups inside the `"UGC & CGI"` showcase section (`#ads`):
    - `group: 'ugc-cgi'` (`AI UGC` / `CGI AD` videos in `/public/videos/ads/`)
    - `group: 'automation'` (`AI AGENT` / `AUTOMATION` videos in `/public/videos/automation/`)
  - **Add, rename, or replace a video:** Drop the pre-processed `.mp4` into `public/videos/ads/<slug>.mp4` or `public/videos/automation/<slug>.mp4`, add a matching poster `.jpg` (for example `ffmpeg -ss 1 -i input.mp4 -frames:v 1 poster.jpg`), update `title`, `category`, `alt`, or `available: true` in `src/data/ads.ts` (never re-encode the pre-processed `.mp4` files).
  - **Filter pills:** Visitors can switch between **All** (default), **UGC & CGI**, and **AI Agents & Automation** above the groups; a group with zero `available: true` items is hidden automatically.
  - **Global playback cap:** `src/hooks/useVideoPlayLimit.tsx` limits concurrent auto-playing videos across the Marquee and Ads/Automation groups to at most 4, automatically pausing the playing video farthest from the viewport center when a 5th enters view.

- **Pricing Plans, Discounts, Payment Terms & Offer Timer**
  - `src/data/pricing.ts` — Edit `PRICING_PLANS` (`Basic`, `Standard`, `Premium`), `PRICING_ADDON` (`Add-on: AI UGC & CGI Ads`), `CUSTOM_AUTOMATION_ADDON` (`Custom AI Automation & AI Agents`), `ADVANCE_PERCENT = 40`, and optional public `advancePaymentLink` URLs. Discount percentages (`XX% OFF`), 40% advance (`getAdvance()`), and 60% balance (`getBalance()`) are automatically calculated from the currently shown price and formatted in INR (`en-IN`).
  - `src/lib/payments.ts` & `src/components/AdvancePaymentModal.tsx` — Clicking **Book [Plan]** or **Add 10 videos** opens the 40% booking confirmation dialog. Configure `startAdvancePayment()` (`TODO:`) with Razorpay/Cashfree/UPI links—always create payment gateway orders on a backend server and never put secret API keys in front-end code.
  - `src/data/payment.ts` — Edit the 3 `"How payment works"` steps (`PAYMENT_STEPS`), `"Payment terms"` accordion bullets (`PAYMENT_TERMS`), and chatbot refund/invoice copy (`REFUND_INVOICE_CHAT_REPLY`).
  - `src/hooks/useOfferTimer.ts` & `src/components/OfferTimer.tsx` — Change `OFFER_MINUTES = 15` to adjust the countdown duration. The timer starts immediately when the landing page loads, stores the end timestamp in `sessionStorage` (with a safe fallback if storage is unavailable), and restores full original prices (and recalculated 40% / 60% payment amounts) at `00:00`.

- **Client Reviews**
  - `src/data/reviews.ts` — Update `REVIEWS` and `REVIEWS_SUMMARY`.

- **Security Architecture, Hardened API Server (`/server`) & WhatsApp / n8n Webhook Integration**
  - See [SECURITY.md](./SECURITY.md) and [docs/whatsapp-n8n-setup.md](./docs/whatsapp-n8n-setup.md) for the full security controls, Render deployment setup, and self-hosted n8n WhatsApp workflow.
  - **Quick local backend setup:**
    1. Copy `.env.example` to `server/.env` (never commit `.env` files).
    2. Start the hardened backend API server alongside Vite dev mode:
       ```bash
       npm run dev:server
       npm run dev
       ```
    3. Visitors land directly on the public portfolio (no visitor login or `/admin` routes exist in this codebase). Leads are stored via `POST /api/leads` (least-privilege `app_backend` Postgres role) and Contact Form enquiries forward through `POST /api/enquiries/whatsapp` to your self-hosted n8n instance.

- **Chatbot Answers & Backend Integration**
  - `src/data/chatbotKB.ts` — Edit keyword responses (`buildChatbotKB()` / `CHATBOT_KB_STATIC`) and welcome/fallback copy.
  - `src/lib/leads.ts` & `src/lib/whatsappEnquiry.ts` — Connect to `VITE_API_BASE_URL` (`/api/leads` and `/api/enquiries/whatsapp`).
  - Optional AI endpoint: set `VITE_CHAT_API_URL` in repository variables to route chat messages to a backend LLM endpoint. Never store secret API keys in front-end code.

- **Contact Form Submission**
  - `src/sections/ContactFooterSection.tsx` — Connects to `submitWhatsAppEnquiry()` in `src/lib/whatsappEnquiry.ts` (`POST /api/enquiries/whatsapp`).
