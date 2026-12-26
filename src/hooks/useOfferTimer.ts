import { useEffect, useRef, useState } from 'react';

export const OFFER_MINUTES = 15;

const STORAGE_KEY = 'sutravia_offer_end_ts';

function getOrCreateEndTime(): number {
  const durationMs = OFFER_MINUTES * 60 * 1000;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
    const endTs = Date.now() + durationMs;
    window.sessionStorage.setItem(STORAGE_KEY, String(endTs));
    return endTs;
  } catch {
    return Date.now() + durationMs;
  }
}

export function formatOfferMMSS(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useOfferTimer(started: boolean) {
  const fullDurationMs = OFFER_MINUTES * 60 * 1000;
  const endTimeRef = useRef<number | null>(
    started ? getOrCreateEndTime() : null
  );

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    started && endTimeRef.current !== null
      ? Math.max(0, endTimeRef.current - Date.now())
      : fullDurationMs
  );

  useEffect(() => {
    if (!started) {
      setRemainingMs(fullDurationMs);
      return;
    }

    if (endTimeRef.current === null) {
      endTimeRef.current = getOrCreateEndTime();
    }

    const endTs = endTimeRef.current;
    const tick = () => {
      setRemainingMs(Math.max(0, endTs - Date.now()));
    };

    tick();
    if (endTs <= Date.now()) return;

    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [fullDurationMs, started]);

  return {
    remainingMs,
    formattedTime: formatOfferMMSS(remainingMs),
    offerExpired: started && remainingMs <= 0,
  };
}
