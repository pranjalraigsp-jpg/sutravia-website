import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Clock, X } from 'lucide-react';
import { ContactButton } from './ContactButton';
import { Logo } from './Logo';
import { HAS_TURNSTILE_SITE_KEY, TurnstileWidget } from './TurnstileWidget';
import {
  ADVANCE_PERCENT,
  BookableItem,
  formatINR,
  getAdvance,
  getBalance,
} from '../data/pricing';
import { submitLead, wakeBackendHealth } from '../lib/leads';
import { startAdvancePayment } from '../lib/payments';

interface AdvancePaymentModalProps {
  item: BookableItem | null;
  offerExpired: boolean;
  formattedTime: string;
  visitor?: {
    name: string;
    email: string;
    phone: string;
  } | null;
  onClose: () => void;
  onBookedWithoutLink: (details: {
    contactOption: string;
    planName: string;
    advanceFormatted: string;
  }) => void;
}

export function AdvancePaymentModal({
  item,
  offerExpired,
  formattedTime,
  visitor,
  onClose,
  onBookedWithoutLink,
}: AdvancePaymentModalProps) {
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetCount, setCaptchaResetCount] = useState(0);
  const [modalError, setModalError] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!item) return;

    wakeBackendHealth();
    setAgreed(false);
    setSubmitting(false);
    setModalError('');
    setCaptchaToken('');
    setCaptchaResetCount((n) => n + 1);
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    const alreadyLocked = prevOverflow === 'hidden';
    if (!alreadyLocked) {
      document.body.style.overflow = 'hidden';
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      if (!alreadyLocked) {
        document.body.style.overflow = prevOverflow;
      }
      prevFocusRef.current?.focus();
    };
  }, [item]);

  const currentPrice = item
    ? offerExpired
      ? item.originalPrice
      : item.discountedPrice
    : 0;
  const advanceAmount = getAdvance(currentPrice);
  const balanceAmount = getBalance(currentPrice);
  const balancePercent = 100 - ADVANCE_PERCENT;

  async function handleContinue() {
    if (!item || !agreed || submitting) return;
    setModalError('');

    if (HAS_TURNSTILE_SITE_KEY && !captchaToken) {
      setModalError('Please complete the security check below.');
      return;
    }

    setSubmitting(true);
    try {
      const paymentResult = await startAdvancePayment({
        plan: item.name,
        price: currentPrice,
        advance: advanceAmount,
        balance: balanceAmount,
        currency: 'INR',
        paymentLink: item.advancePaymentLink,
      });

      if (visitor?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitor.email)) {
        await submitLead({
          name: visitor.name || 'Website Visitor',
          email: visitor.email,
          phone: visitor.phone || undefined,
          message: `Booking ${item.name}: pay ${formatINR(advanceAmount)} (${ADVANCE_PERCENT}%) to start, ${formatINR(balanceAmount)} after completion.`,
          captchaToken: captchaToken || 'dev-local-bypass',
          source: 'book-button',
        });
      }

      if (paymentResult.openedExternalLink) {
        onClose();
      } else {
        onBookedWithoutLink({
          contactOption: item.contactOption,
          planName: item.name,
          advanceFormatted: formatINR(advanceAmount),
        });
      }
    } catch (err) {
      setCaptchaResetCount((n) => n + 1);
      setModalError(
        err instanceof Error
          ? err.message
          : 'Could not submit booking request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {item ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirm-title"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.95, y: 14 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: 12 }
            }
            transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[32px] border-2 border-[#D7E2EA]/30 bg-[#0C0C0C] p-6 md:p-10 relative my-auto focus:outline-none"
            style={{
              boxShadow:
                '0 0 60px rgba(182, 0, 168, 0.22), 0 0 28px rgba(118, 33, 176, 0.28)',
            }}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close booking confirmation"
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-[#D7E2EA]/75 hover:text-white hover:bg-[#D7E2EA]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center text-center mb-6">
              <Logo variant="icon" className="h-10 w-10 mb-3" />
              <h2
                id="booking-confirm-title"
                className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#D7E2EA]"
              >
                Confirm your booking
              </h2>
              <p className="text-sm sm:text-base font-medium uppercase tracking-wider text-[#D7E2EA]/80 mt-1">
                {item.name}
              </p>

              <div className="flex items-baseline justify-center gap-2.5 mt-2 tabular-nums">
                {!offerExpired ? (
                  <span className="text-sm sm:text-base text-[#D7E2EA]/45 line-through">
                    {formatINR(item.originalPrice)}
                  </span>
                ) : null}
                <span className="text-xl sm:text-2xl font-bold text-white">
                  {formatINR(currentPrice)}
                </span>
              </div>
            </div>

            {/* Highlighted 40% / 60% Breakdown */}
            <div className="rounded-2xl border border-[#D7E2EA]/20 bg-[#131313] p-5 text-center mb-5">
              <p className="text-xs uppercase tracking-widest text-[#D7E2EA]/75 font-medium">
                Pay now ({ADVANCE_PERCENT}% advance)
              </p>
              <p className="hero-heading font-black text-4xl sm:text-5xl leading-none tracking-tight tabular-nums mt-2">
                {formatINR(advanceAmount)}
              </p>

              <div className="mt-4 pt-3 border-t border-[#D7E2EA]/10 space-y-1 text-xs sm:text-sm tabular-nums">
                <p className="text-[#D7E2EA]/80 font-light">
                  Pay after the work is completed ({balancePercent}%):{' '}
                  <span className="text-[#D7E2EA] font-medium">
                    {formatINR(balanceAmount)}
                  </span>
                </p>
                <p className="text-[#D7E2EA]/55 font-light">
                  Total {formatINR(currentPrice)}
                </p>
              </div>
            </div>

            {/* 3 Short Bullets */}
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#D7E2EA]/85 font-light mb-5">
              {[
                `Your ${ADVANCE_PERCENT}% advance starts the work`,
                'We share a preview link so you can review progress',
                `Pay the remaining ${balancePercent}% when you are happy, before final handover`,
              ].map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-[#D7E2EA]/10 border border-[#D7E2EA]/30 flex items-center justify-center shrink-0 text-[#D7E2EA]">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {/* Synchronized Timer Line */}
            <div className="mb-5 text-center">
              {offerExpired ? (
                <p className="text-xs font-medium text-[#ff8f98] bg-[#7a0010]/60 border border-[#ff2d3d]/60 rounded-xl px-3 py-2">
                  Offer expired, full prices now apply
                </p>
              ) : (
                <p className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#ff8f98] bg-[#7a0010]/45 border border-[#ff2d3d]/45 rounded-xl px-3 py-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  Offer price valid for {formattedTime}
                </p>
              )}
            </div>

            {/* Required Understanding Checkbox */}
            <div className="flex items-start gap-2.5 mb-6">
              <input
                id="booking-agree"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#D7E2EA]/40 bg-[#141414] accent-[#B600A8] shrink-0 cursor-pointer"
              />
              <label
                htmlFor="booking-agree"
                className="text-xs sm:text-sm text-[#D7E2EA]/80 font-light leading-snug cursor-pointer"
              >
                I understand that {ADVANCE_PERCENT}% is paid now and the
                remaining {balancePercent}% after completion.
              </label>
            </div>

            <TurnstileWidget
              onToken={setCaptchaToken}
              onExpire={() => setCaptchaToken('')}
              resetCounter={captchaResetCount}
              className="mb-4"
            />

            {modalError ? (
              <p role="alert" className="text-xs text-[#FF7A90] text-center mb-4">
                {modalError}
              </p>
            ) : null}

            {/* Buttons */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border-2 border-[#D7E2EA]/50 text-[#D7E2EA] font-medium uppercase tracking-widest px-7 py-3 text-xs sm:text-sm hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
              >
                Cancel
              </button>

              <ContactButton
                type="button"
                label={submitting ? 'Sending...' : 'Continue'}
                disabled={!agreed || submitting}
                onClick={() => void handleContinue()}
                className="w-full sm:w-auto"
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
