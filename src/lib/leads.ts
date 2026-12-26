export type LeadSource =
  | 'welcome-gate'
  | 'chatbot'
  | 'contact-form'
  | 'book-button';

export interface LeadSubmissionInput {
  name: string;
  email: string;
  phone?: string;
  message?: string;
  source: LeadSource;
  website?: string; // Hidden honeypot field
  captchaToken: string;
}

export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

let lastWakeAttemptTs = 0;

/**
 * Lightweight /health probe called when the lead popup/form opens so a sleeping
 * free-tier Render instance starts waking before the visitor clicks submit.
 */
export function wakeBackendHealth(): void {
  const now = Date.now();
  if (now - lastWakeAttemptTs < 30_000) return;
  lastWakeAttemptTs = now;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  void fetch(`${getApiBaseUrl()}/health`, {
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

export async function submitLead(
  payload: LeadSubmissionInput
): Promise<{ status: 'ok'; message: string }> {
  const controller = new AbortController();
  // Allow sufficient time for free-tier Render cold wakeups
  const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone?.trim() || null,
        message: payload.message?.trim() || '',
        source: payload.source,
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
      return {
        status: 'ok',
        message: data.message || 'Thank you! Your enquiry has been received.',
      };
    }

    if (res.status === 429) {
      throw new Error(
        data.error ||
          'Too many submissions. Please wait a few minutes before trying again.'
      );
    }

    if (res.status === 409) {
      throw new Error(
        data.error ||
          'You already submitted this enquiry recently. Please wait a few minutes.'
      );
    }

    if (res.status >= 500) {
      throw new Error(
        'Our enquiry server is temporarily busy. Please try again in a minute or message us on WhatsApp.'
      );
    }

    throw new Error(
      data.error || 'Please check your details and complete the verification check.'
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'The server is waking up and took too long to respond. Please click send once more.'
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Unable to reach the server right now. Please try again or reach out on WhatsApp.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
