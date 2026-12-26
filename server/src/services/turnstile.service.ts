export interface TurnstileVerificationResult {
  ok: boolean;
  errorCodes?: string[];
}

export type TurnstileVerifier = (
  token: string,
  remoteIp: string
) => Promise<TurnstileVerificationResult>;

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function createTurnstileVerifier(
  secretKey: string,
  fetchFn: typeof fetch = fetch,
  isProduction = true
): TurnstileVerifier {
  return async (token: string, remoteIp: string) => {
    if (!token.trim()) {
      return { ok: false, errorCodes: ['missing-input-response'] };
    }

    if (
      !isProduction &&
      secretKey === 'dev-local-turnstile-secret' &&
      token === 'dev-local-bypass'
    ) {
      return { ok: true };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const form = new URLSearchParams({
        secret: secretKey,
        response: token,
        remoteip: remoteIp,
      });

      const res = await fetchFn(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: controller.signal,
      });
      if (!res.ok) {
        return { ok: false, errorCodes: [`http-${res.status}`] };
      }

      const data = (await res.json()) as {
        success?: boolean;
        'error-codes'?: string[];
      };
      return {
        ok: data.success === true,
        errorCodes: data['error-codes'],
      };
    } catch {
      return { ok: false, errorCodes: ['turnstile-unreachable'] };
    } finally {
      clearTimeout(timer);
    }
  };
}
