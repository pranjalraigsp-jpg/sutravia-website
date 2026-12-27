import { SITE } from '../data/site';
import { getApiBaseUrl } from './leads';

export interface ContactWhatsAppEnquiryInput {
  name: string;
  countryCode: string;
  phone: string;
  email: string;
  selectedService: string;
  selectedPackage: string;
  selectedPrice: string;
  projectRequirements: string;
  additionalMessage?: string;
  submittedDate: string;
  submittedTime: string;
  website?: string; // Hidden honeypot field
  captchaToken: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;
const DUPLICATE_STORAGE_KEY = 'sutravia_recent_whatsapp_enquiry_fp';
const inMemoryRecentEnquiries = new Map<string, number>();

export function normalizeNationalPhoneDigits(
  rawPhone: string,
  countryCode: string
): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (countryCode === '+91') {
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2);
    }
    if (digits.length === 11 && digits.startsWith('0')) {
      return digits.slice(1);
    }
  }
  if (countryCode === '+1' && digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1);
  }
  return digits;
}

function buildEnquiryFingerprint(input: {
  email: string;
  fullPhone: string;
  selectedService: string;
  selectedPackage: string;
  projectRequirements: string;
}): string {
  return [
    input.email.toLowerCase(),
    input.fullPhone,
    input.selectedService,
    input.selectedPackage,
    input.projectRequirements.slice(0, 160).toLowerCase(),
  ].join('|');
}

function isDuplicateRecentEnquiry(fp: string): boolean {
  const now = Date.now();
  const memTs = inMemoryRecentEnquiries.get(fp);
  if (memTs && now - memTs < DUPLICATE_WINDOW_MS) {
    return true;
  }
  try {
    const raw = window.sessionStorage.getItem(DUPLICATE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { fp?: string; ts?: number };
    return (
      parsed.fp === fp &&
      typeof parsed.ts === 'number' &&
      now - parsed.ts < DUPLICATE_WINDOW_MS
    );
  } catch {
    return false;
  }
}

function recordSubmittedEnquiry(fp: string): void {
  const now = Date.now();
  inMemoryRecentEnquiries.set(fp, now);
  try {
    window.sessionStorage.setItem(
      DUPLICATE_STORAGE_KEY,
      JSON.stringify({ fp, ts: now })
    );
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Submits Contact Form enquiries exclusively through the backend WhatsApp webhook relay
 * (POST /api/enquiries/whatsapp -> self-hosted n8n -> Meta WhatsApp Cloud API).
 * Strictly does NOT use Supabase.
 */
export async function submitWhatsAppEnquiry(
  payload: ContactWhatsAppEnquiryInput
): Promise<{ status: 'ok'; delivered: true; message: string }> {
  if (payload.website && payload.website.trim().length > 0) {
    throw new Error('Submission rejected.');
  }

  const name = payload.name.trim().replace(/\s+/g, ' ');
  const countryCode = payload.countryCode.trim();
  const digits = normalizeNationalPhoneDigits(payload.phone, countryCode);
  const email = payload.email.trim().toLowerCase();
  const projectRequirements = payload.projectRequirements.trim();
  const additionalMessage = (payload.additionalMessage || '').trim();

  if (name.length < 2 || name.length > 100) {
    throw new Error('Please enter your full name (2–100 characters).');
  }

  if (countryCode === '+91' && !/^[6-9]\d{9}$/.test(digits)) {
    throw new Error(
      'Enter a valid 10-digit Indian WhatsApp / mobile number starting with 6–9.'
    );
  }

  if (countryCode === '+1' && !/^\d{10}$/.test(digits)) {
    throw new Error('Enter a valid 10-digit US phone / WhatsApp number.');
  }

  if (digits.length < 7 || digits.length > 15) {
    throw new Error('Please enter a valid phone / WhatsApp number.');
  }

  if (!EMAIL_RE.test(email) || email.length > 254) {
    throw new Error('Please enter a valid email address.');
  }

  if (projectRequirements.length < 10 || projectRequirements.length > 1500) {
    throw new Error(
      'Please describe your project requirements (10–1500 characters).'
    );
  }

  if (additionalMessage.length > 1000) {
    throw new Error('Additional message must be under 1000 characters.');
  }

  const fullPhone = `${countryCode}${digits}`;
  const fp = buildEnquiryFingerprint({
    email,
    fullPhone,
    selectedService: payload.selectedService,
    selectedPackage: payload.selectedPackage,
    projectRequirements,
  });

  if (isDuplicateRecentEnquiry(fp)) {
    throw new Error(
      'You already submitted this enquiry recently. Please wait a few minutes before sending again.'
    );
  }

  const apiBase = getApiBaseUrl();
  if (!apiBase && !import.meta.env.DEV) {
    throw new Error(
      `Direct enquiry server is not connected yet. Please email ${SITE.contact.email} directly.`
    );
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(`${apiBase}/api/enquiries/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        name,
        countryCode,
        phone: fullPhone,
        email,
        selectedService: payload.selectedService.trim(),
        selectedPackage: payload.selectedPackage.trim(),
        selectedPrice: payload.selectedPrice.trim(),
        projectRequirements,
        additionalMessage,
        submittedDate: payload.submittedDate.trim(),
        submittedTime: payload.submittedTime.trim(),
        website: payload.website || '',
        captchaToken: payload.captchaToken,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      delivered?: boolean;
      message?: string;
      error?: string;
    };

    // Never falsely report WhatsApp delivery unless backend + n8n explicitly confirmed delivery
    if (res.ok && data.delivered === true) {
      recordSubmittedEnquiry(fp);
      return {
        status: 'ok',
        delivered: true,
        message:
          data.message ||
          'Thank you! Your enquiry has been delivered. Pranjal will reach out on WhatsApp or email shortly.',
      };
    }

    if (res.status === 429) {
      throw new Error(
        data.error ||
          'Too many submissions. Please wait a few minutes before trying again.'
      );
    }

    if (res.status === 409) {
      recordSubmittedEnquiry(fp);
      throw new Error(
        data.error ||
          'You already submitted this enquiry recently. Please wait a few minutes.'
      );
    }

    throw new Error(
      data.error ||
        'Could not deliver your enquiry right now. Please try again in a moment.'
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'The enquiry server took too long to respond. Please click Send once more.'
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Unable to reach the enquiry server right now. Please check your connection and try again.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
