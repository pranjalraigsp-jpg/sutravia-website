export type LeadSource = 'chatbot' | 'contact-form' | 'book-button';

export interface LeadSubmissionInput {
  name: string;
  email: string;
  phone?: string;
  service?: string;
  message?: string;
  source: LeadSource;
  website?: string; // Hidden honeypot field
  captchaToken: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;
const DUPLICATE_STORAGE_KEY = 'sutravia_recent_lead_fp';
const inMemoryRecentLeads = new Map<string, number>();

export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

let lastWakeAttemptTs = 0;

/**
 * Lightweight /health probe called when the lead popup/form opens so a sleeping
 * free-tier backend starts waking before the visitor clicks submit.
 */
export function wakeBackendHealth(): void {
  const apiBase = getApiBaseUrl();
  if (!apiBase && !import.meta.env.DEV) return;

  const now = Date.now();
  if (now - lastWakeAttemptTs < 30_000) return;
  lastWakeAttemptTs = now;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  void fetch(`${apiBase}/health`, {
    method: 'GET',
    signal: controller.signal,
  })
    .catch(() => {
      // Non-blocking wake ping; submission handles offline/timeout UX explicitly
    })
    .finally(() => {
      window.clearTimeout(timer);
    });
}

function buildLeadFingerprint(payload: {
  email: string;
  source: LeadSource;
  message: string;
}): string {
  return `${payload.email.toLowerCase()}|${payload.source}|${payload.message.slice(0, 160)}`;
}

function isDuplicateRecentLead(fp: string): boolean {
  const now = Date.now();
  const memTs = inMemoryRecentLeads.get(fp);
  if (memTs && now - memTs < DUPLICATE_WINDOW_MS) {
    return true;
  }

  try {
    const raw = window.sessionStorage.getItem(DUPLICATE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { fp?: string; ts?: number };
    if (
      parsed.fp === fp &&
      typeof parsed.ts === 'number' &&
      now - parsed.ts < DUPLICATE_WINDOW_MS
    ) {
      return true;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
  return false;
}

function recordSubmittedLeadFingerprint(fp: string): void {
  const now = Date.now();
  inMemoryRecentLeads.set(fp, now);
  try {
    window.sessionStorage.setItem(
      DUPLICATE_STORAGE_KEY,
      JSON.stringify({ fp, ts: now })
    );
  } catch {
    // Ignore storage access errors
  }
}

function validateAndNormalizeLead(payload: LeadSubmissionInput) {
  if (payload.website && payload.website.trim().length > 0) {
    throw new Error('Submission rejected.');
  }

  const name = payload.name.trim().replace(/\s+/g, ' ');
  const email = payload.email.trim().toLowerCase();
  const phone = payload.phone?.trim() || null;
  const service = payload.service?.trim() || '';
  const message = payload.message?.trim() || '';

  if (name.length < 2 || name.length > 100) {
    throw new Error('Please enter your full name (2–100 characters).');
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    throw new Error('Please enter a valid email address.');
  }
  if (phone && (phone.length > 32 || !/^[+0-9\s()-]{7,32}$/.test(phone))) {
    throw new Error('Please enter a valid phone number.');
  }
  if (message.length > 2000) {
    throw new Error('Project details must be under 2000 characters.');
  }

  return { name, email, phone, service, message, source: payload.source };
}

export async function submitLead(
  payload: LeadSubmissionInput
): Promise<{ status: 'ok'; message: string; timestamp: string }> {
  const clean = validateAndNormalizeLead(payload);
  const fp = buildLeadFingerprint(clean);

  if (isDuplicateRecentLead(fp)) {
    throw new Error(
      'You already submitted this enquiry recently. Please wait a few minutes before sending again.'
    );
  }

  const submittedAt = new Date().toISOString();
  const apiBase = getApiBaseUrl();
  if (!apiBase && !import.meta.env.DEV) {
    throw new Error(
      'Enquiry endpoint is not configured yet. Please reach out via the Contact Form or email hello@sutravia.com.'
    );
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(`${apiBase}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        name: clean.name,
        email: clean.email,
        phone: clean.phone,
        message: clean.message,
        source: clean.source,
        website: payload.website || '',
        captchaToken: payload.captchaToken,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      error?: string;
    };

    if (res.ok) {
      recordSubmittedLeadFingerprint(fp);
      return {
        status: 'ok',
        message: data.message || 'Thank you! Your enquiry has been received.',
        timestamp: submittedAt,
      };
    }

    if (res.status === 429) {
      throw new Error(
        data.error ||
          'Too many submissions. Please wait a few minutes before trying again.'
      );
    }

    if (res.status === 409) {
      recordSubmittedLeadFingerprint(fp);
      throw new Error(
        data.error ||
          'You already submitted this enquiry recently. Please wait a few minutes.'
      );
    }

    if (res.status >= 500) {
      throw new Error(
        'Our enquiry server is temporarily busy. Please try again in a minute or email hello@sutravia.com.'
      );
    }

    throw new Error(
      data.error || 'Please check your details and complete the verification check.'
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'The server took too long to respond. Please click send once more.'
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Unable to reach the server right now. Please try again or email hello@sutravia.com.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
