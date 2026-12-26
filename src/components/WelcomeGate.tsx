import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import { ContactButton } from './ContactButton';
import { Logo } from './Logo';
import { HAS_TURNSTILE_SITE_KEY, TurnstileWidget } from './TurnstileWidget';
import {
  COUNTRIES,
  CountryOption,
  GATE_REQUIRED,
  saveGateVisitor,
} from '../config/gate';
import { submitLead, wakeBackendHealth } from '../lib/leads';

export interface WelcomeVisitor {
  name: string;
  email: string;
  phone: string;
  countryCode: '+91' | '+1';
}

interface WelcomeGateProps {
  isOpen: boolean;
  isPrivacyOpen: boolean;
  onOpenPrivacy: () => void;
  onComplete: (visitor: WelcomeVisitor) => void;
  onSkip: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePhone(country: CountryOption['code'], digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (country === 'IN') {
    if (!/^[6-9]\d{9}$/.test(clean)) {
      return 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    return '';
  }
  if (!/^\d{10}$/.test(clean)) {
    return 'Enter a valid 10-digit US phone number.';
  }
  return '';
}

function getFirstName(name: string, email: string): string {
  const trimmed = name.trim();
  if (trimmed) return trimmed.split(/\s+/)[0];
  return email.split('@')[0] || 'there';
}

const inputPillClass =
  'w-full rounded-full bg-[#141414] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors';

/**
 * Lead-only visitor enquiry popup.
 * Public visitor sign-up / registration is intentionally disabled (single-admin portfolio).
 */
export function WelcomeGate({
  isOpen,
  isPrivacyOpen,
  onOpenPrivacy,
  onComplete,
  onSkip,
}: WelcomeGateProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [phoneDigits, setPhoneDigits] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetCount, setCaptchaResetCount] = useState(0);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedName, setCompletedName] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onSkipRef = useRef(onSkip);
  onSkipRef.current = onSkip;
  const prefersReducedMotion = useReducedMotion();

  const cleanPhoneDigits = phoneDigits.replace(/\D/g, '');
  const phoneError = validatePhone(country.code, cleanPhoneDigits);

  // Wake sleeping free-tier backend & lock body scroll strictly while WelcomeGate is open
  useEffect(() => {
    if (!isOpen) return;

    wakeBackendHealth();
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow =
        prevOverflow === 'hidden' ? '' : prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  // Focus initialization, focus trap, and Escape handling
  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      if (isPrivacyOpen) return;
      if (closeBtnRef.current) {
        closeBtnRef.current.focus();
      } else if (nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
        dialogRef.current?.focus();
      }
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPrivacyOpen) return;

      if (e.key === 'Escape' && !GATE_REQUIRED) {
        e.preventDefault();
        onSkipRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
    };
  }, [isOpen, isPrivacyOpen]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting || completedName) return;
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (phoneError) {
      setError(phoneError);
      return;
    }

    if (!consent) {
      setError(
        'Please agree to the contact consent and Privacy Policy to continue.'
      );
      return;
    }

    if (HAS_TURNSTILE_SITE_KEY && !captchaToken) {
      setError('Please complete the security check before continuing.');
      return;
    }

    setSubmitting(true);
    try {
      const fullPhone = `${country.dialCode}${cleanPhoneDigits}`;
      await submitLead({
        name: trimmedName,
        email: trimmedEmail,
        phone: fullPhone,
        message: 'Welcome Gate Enquiry',
        website: honeypot,
        captchaToken: captchaToken || 'dev-local-bypass',
        source: 'welcome-gate',
      });

      saveGateVisitor({
        name: trimmedName,
        email: trimmedEmail,
        phone: fullPhone,
      });

      setCompletedName(getFirstName(trimmedName, trimmedEmail));
      window.setTimeout(() => {
        onComplete({
          name: trimmedName,
          email: trimmedEmail,
          phone: cleanPhoneDigits,
          countryCode: country.dialCode,
        });
      }, 650);
    } catch (err) {
      setCaptchaResetCount((n) => n + 1);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your details. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-gate-title"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => {
            if (!GATE_REQUIRED && !isPrivacyOpen) onSkip();
          }}
          className="fixed inset-0 z-[60] bg-[#0C0C0C]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.95, y: 16 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: 12 }
            }
            transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto overflow-x-hidden rounded-[32px] border-2 border-[#D7E2EA]/30 bg-[#0C0C0C] p-6 md:p-10 relative focus:outline-none"
            style={{
              boxShadow:
                '0 0 60px rgba(182, 0, 168, 0.22), 0 0 28px rgba(118, 33, 176, 0.28)',
            }}
          >
            {!GATE_REQUIRED ? (
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onSkip}
                aria-label="Close welcome dialog"
                className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-[#D7E2EA]/75 hover:text-white hover:bg-[#D7E2EA]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            ) : null}

            <div className="flex flex-col items-center text-center mb-5">
              <Logo variant="icon" className="h-11 w-11 mb-3" />
              <h2
                id="welcome-gate-title"
                className="hero-heading font-black uppercase leading-none tracking-tight"
                style={{ fontSize: 'clamp(1.75rem, 5vw, 2.4rem)' }}
              >
                Welcome to Sutravia
              </h2>
              <p className="text-[#D7E2EA] font-light text-sm sm:text-base mt-2 leading-relaxed">
                Enter your details to continue and get a free quote for your
                project.
              </p>
            </div>

            {completedName ? (
              <div className="py-8 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#14998F]/20 border border-[#14998F] flex items-center justify-center text-[#14998F]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-[#D7E2EA] font-semibold text-xl">
                  Thank you, {completedName}!
                </p>
                <p className="text-[#D7E2EA]/70 text-xs sm:text-sm font-light">
                  Unlocking the full Sutravia experience...
                </p>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="space-y-4">
                {/* Anti-bot honeypot */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="gate-website">Website</label>
                  <input
                    id="gate-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="gate-name"
                    className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                  >
                    Your Name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="gate-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rohan Mehta"
                    className={inputPillClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="gate-email"
                    className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                  >
                    Email Address
                  </label>
                  <input
                    id="gate-email"
                    type="email"
                    autoComplete="email"
                    maxLength={150}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className={inputPillClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="gate-phone"
                    className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                  >
                    Phone Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country code"
                      value={country.code}
                      onChange={(e) => {
                        const found = COUNTRIES.find(
                          (c) => c.code === e.target.value
                        );
                        if (found) setCountry(found);
                      }}
                      className="rounded-full bg-[#141414] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-3.5 py-3 text-sm text-[#D7E2EA] shrink-0"
                    >
                      {COUNTRIES.map((c) => (
                        <option
                          key={c.code}
                          value={c.code}
                          className="bg-[#0C0C0C]"
                        >
                          {c.flag} {c.dialCode}
                        </option>
                      ))}
                    </select>

                    <input
                      id="gate-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={14}
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(e.target.value)}
                      placeholder={
                        country.code === 'IN' ? '9876543210' : '5551234567'
                      }
                      className={`${inputPillClass} flex-1 min-w-0 tabular-nums`}
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    id="gate-consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#D7E2EA]/40 bg-[#141414] accent-[#B600A8] shrink-0 cursor-pointer"
                  />
                  <label
                    htmlFor="gate-consent"
                    className="text-xs text-[#D7E2EA]/75 font-light leading-relaxed cursor-pointer"
                  >
                    I agree to be contacted by Sutravia on this email and phone
                    number about my enquiry.{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="underline text-[#D7E2EA] hover:text-white font-normal"
                    >
                      Privacy Policy
                    </button>
                  </label>
                </div>

                <TurnstileWidget
                  onToken={setCaptchaToken}
                  onExpire={() => setCaptchaToken('')}
                  resetCounter={captchaResetCount}
                  className="pt-1"
                />

                <div aria-live="polite" className="min-h-[18px]">
                  {error ? (
                    <p role="alert" className="text-xs text-[#FF7A90]">
                      {error}
                    </p>
                  ) : null}
                </div>

                <ContactButton
                  type="submit"
                  disabled={submitting}
                  label={submitting ? 'Sending...' : 'Continue'}
                  className="w-full"
                />

                {!GATE_REQUIRED ? (
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={onSkip}
                      className="text-xs uppercase tracking-wider text-[#D7E2EA]/60 hover:text-[#D7E2EA] underline transition-colors"
                    >
                      Skip for now
                    </button>
                  </div>
                ) : null}
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
