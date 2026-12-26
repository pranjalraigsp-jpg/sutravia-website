# Sutravia Contact Form → n8n → WhatsApp Business Cloud API Setup

This integration forwards Contact Form enquiries securely from your Express backend ([server/src/routes/index.ts](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/server/src/routes/index.ts)) to your self-hosted **n8n** instance, which delivers a formatted alert directly to your private WhatsApp Business number via **Meta WhatsApp Cloud API**.

- **Zero Supabase usage** on Contact Form WhatsApp notifications.
- **Zero public exposure** of your private WhatsApp number, Meta access token, or webhook secret.

---

## Step 1: Configure Meta WhatsApp Cloud API
1. Go to `https://developers.facebook.com` and create a **Business** app linked to your Meta Business Portfolio.
2. Add the **WhatsApp** product.
3. Choose how to manage your WhatsApp Business number:
   - **Recommended (Zero impact on your phone app):** Use a dedicated sender number (or Meta's test number during initial testing) as the Cloud API **sender**, and receive notifications **on** your private WhatsApp Business mobile number. Your mobile WhatsApp Business App remains 100% untouched.
   - **Coexistence (`+91` supported on v2.24.17+):** If using the same mobile number for both sending and app usage, onboard exclusively via Meta Embedded Signup (`coex: true` with a Meta Tech Provider) — never disconnect or overwrite the number with standalone Cloud API registration. Keep opening the mobile app at least once every 10–12 days.
4. Copy your **Phone Number ID** (`WHATSAPP_PHONE_NUMBER_ID`) and generate a **Permanent System User Access Token** (`WHATSAPP_ACCESS_TOKEN`) under **Business Settings → System Users** with `whatsapp_business_messaging`.
5. Create and submit an approved **Utility** template named `sutravia_new_enquiry_alert` (Category: **Utility**, Language: **English (`en`)**) with body text containing `{{1}}` through `{{10}}` matching the Section 4 layout:
   ```text
   NEW CLIENT ENQUIRY – SUTRVIA

   CUSTOMER INFORMATION:
   Name: {{1}}
   WhatsApp Number: {{2}}
   Email: {{3}}

   SERVICE DETAILS:
   Selected Service: {{4}}
   Selected Package: {{5}}
   Selected Price: {{6}}

   PROJECT REQUIREMENTS:
   {{7}}

   ADDITIONAL MESSAGE:
   {{8}}

   SUBMISSION DETAILS:
   Date: {{9}}
   Time: {{10}}

   Status: New Enquiry
   ```

---

## Step 2: Import the Workflow into Self-Hosted n8n
1. Import [n8n/sutravia-contact-to-whatsapp.json](file:///C:/Users/raira/.gemini/antigravity/scratch/sutravia-portfolio/n8n/sutravia-contact-to-whatsapp.json) in n8n.
2. Set these n8n environment variables (in your n8n container/server environment, never in frontend files):
   - `N8N_WEBHOOK_SECRET` = strong random 32+ character string (must match `server/.env`)
   - `WHATSAPP_PHONE_NUMBER_ID` = Meta Cloud API Phone Number ID
   - `WHATSAPP_ACCESS_TOKEN` = Meta Permanent System User Token
   - `WHATSAPP_TEMPLATE_NAME` = `sutravia_new_enquiry_alert`
3. **Activate** the workflow in n8n and copy the Production HTTPS Webhook URL (`https://your-n8n-domain/webhook/sutravia-whatsapp-enquiry`).

---

## Step 3: Set Backend Variables (`server/.env` / Render Dashboard)
Never commit `server/.env`. Set:
- `N8N_WEBHOOK_URL=https://your-n8n-domain/webhook/sutravia-whatsapp-enquiry`
- `N8N_WEBHOOK_SECRET=<SAME_SECRET_AS_N8N>`
- `WHATSAPP_RECIPIENT_NUMBER=+91XXXXXXXXXX`

---

## Step 4: Verify End-to-End Delivery Before Going Live
1. Submit a test enquiry in the Contact Form at `#contact`.
2. Confirm HTTP `200 { "status": "ok", "delivered": true }` returns from `/api/enquiries/whatsapp`.
3. Confirm the full formatted WhatsApp message arrives on your WhatsApp Business account.
