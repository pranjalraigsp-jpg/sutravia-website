import { useEffect, useRef } from 'react';

interface TurnstileWidgetProps {
  onToken: (token: string) => void;
  onExpire?: () => void;
  resetCounter?: number;
  className?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        opts: {
          sitekey: string;
          theme?: 'dark' | 'light';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset?: (widgetId?: string) => void;
      remove?: (widgetId: string) => void;
    };
  }
}

export const HAS_TURNSTILE_SITE_KEY = Boolean(
  import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
);

export function TurnstileWidget({
  onToken,
  onExpire,
  resetCounter = 0,
  className = '',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const onTokenRef = useRef(onToken);
  const onExpireRef = useRef(onExpire);
  onTokenRef.current = onToken;
  onExpireRef.current = onExpire;

  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    let cancelled = false;
    let attachedScript: HTMLScriptElement | null = null;
    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      containerRef.current.innerHTML = '';
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'dark',
        callback: (token) => onTokenRef.current(token),
        'expired-callback': () => {
          onTokenRef.current('');
          onExpireRef.current?.();
        },
        'error-callback': () => {
          onTokenRef.current('');
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
      );
      if (existingScript) {
        attachedScript = existingScript;
        existingScript.addEventListener('load', renderWidget);
      } else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        attachedScript = script;
        script.addEventListener('load', renderWidget);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      attachedScript?.removeEventListener('load', renderWidget);
      if (widgetIdRef.current && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore unmount cleanup errors
        }
      }
      widgetIdRef.current = undefined;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetCounter > 0 && widgetIdRef.current && window.turnstile?.reset) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        onTokenRef.current('');
      } catch {
        // Ignore reset failures
      }
    }
  }, [resetCounter]);

  if (!siteKey) {
    if (!import.meta.env.DEV) {
      return null;
    }
    return (
      <p className={`text-[11px] text-[#D7E2EA]/50 text-center ${className}`}>
        Dev mode: Turnstile active when <code className="text-[#D7E2EA]/75">VITE_TURNSTILE_SITE_KEY</code> is set.
      </p>
    );
  }

  return <div ref={containerRef} className={`flex justify-center ${className}`} />;
}
