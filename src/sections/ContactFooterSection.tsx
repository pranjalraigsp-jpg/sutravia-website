import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Instagram,
  Linkedin,
  Mail,
  Youtube,
} from 'lucide-react';
import { ContactButton } from '../components/ContactButton';
import { FadeIn } from '../components/FadeIn';
import { Logo } from '../components/Logo';
import {
  HAS_TURNSTILE_SITE_KEY,
  TurnstileWidget,
} from '../components/TurnstileWidget';
import {
  ADVANCE_PERCENT,
  formatINR,
  getAdvance,
  getBalance,
  getPlanPriceByOption,
} from '../data/pricing';
import {
  COUNTRIES,
  ENQUIRY_PACKAGES,
  ENQUIRY_SERVICES,
  NAV_LINKS,
  SITE,
} from '../data/site';
import { wakeBackendHealth } from '../lib/leads';
import {
  normalizeNationalPhoneDigits,
  submitWhatsAppEnquiry,
} from '../lib/whatsappEnquiry';

interface FormState {
  name: string;
  countryCode: string;
  phone: string;
  email: string;
  selectedService: string;
  selectedPackage: string;
  projectRequirements: string;
  additionalMessage: string;
  website: string;
}

interface ContactFooterSectionProps {
  selectedService?: string;
  selectionNonce?: number;
  openContactNonce?: number;
  offerExpired?: boolean;
  bookingBanner?: string;
  onOpenPrivacy: () => void;
}

function mapQuoteSelection(option: string): {
  service: string;
  pkg: string;
} {
  if (option === 'Basic' || option === 'Standard' || option === 'Premium') {
    return { service: 'Website Development', pkg: option };
  }
  if (option === 'UGC & CGI Ads Add-on') {
    return { service: 'AI UGC Ads', pkg: 'UGC & CGI Ads Add-on' };
  }
  if (option === 'Custom AI Automation / AI Agent') {
    return {
      service: 'AI Automation',
      pkg: 'Custom Quote (Scope-Based)',
    };
  }
  if (
    ENQUIRY_SERVICES.includes(option as (typeof ENQUIRY_SERVICES)[number])
  ) {
    return {
      service: option,
      pkg: 'Custom Quote (Scope-Based)',
    };
  }
  return {
    service: ENQUIRY_SERVICES[0],
    pkg: ENQUIRY_PACKAGES[1],
  };
}

function getSelectedPricingDetails(
  selectedPackage: string,
  offerExpired: boolean
): { priceSummary: string; paymentNote: string } {
  const price = getPlanPriceByOption(selectedPackage, offerExpired);
  if (price !== null) {
    const advance = formatINR(getAdvance(price));
    const balance = formatINR(getBalance(price));
    const tier = offerExpired ? 'Regular Price' : 'Launch Offer Price';
    return {
      priceSummary: `${formatINR(price)} (${tier})`,
      paymentNote: `Selected package ${selectedPackage}: ${formatINR(price)} (${tier}) — ${ADVANCE_PERCENT}% advance ${advance} to start, ${balance} after completion.`,
    };
  }
  return {
    priceSummary: 'Custom Quote (Based on Scope)',
    paymentNote: `Custom quote after scope review. ${ADVANCE_PERCENT}% advance to start, the rest on completion.`,
  };
}

const initialFormState: FormState = {
  name: '',
  countryCode: '+91',
  phone: '',
  email: '',
  selectedService: ENQUIRY_SERVICES[0],
  selectedPackage: ENQUIRY_PACKAGES[1],
  projectRequirements: '',
  additionalMessage: '',
  website: '',
};

export function ContactFooterSection({
  selectedService,
  selectionNonce,
  openContactNonce,
  offerExpired = false,
  bookingBanner,
  onOpenPrivacy,
}: ContactFooterSectionProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() => ({ ...initialFormState }));
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [lastSubmittedAt, setLastSubmittedAt] = useState<string>('');
  const [lastPaymentSummary, setLastPaymentSummary] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetCount, setCaptchaResetCount] = useState(0);

  const { priceSummary, paymentNote } = getSelectedPricingDetails(
    form.selectedPackage,
    offerExpired
  );

  useEffect(() => {
    if (!selectedService) return;
    const mapped = mapQuoteSelection(selectedService);
    setSubmitted(false);
    setError('');
    setForm((prev) => ({
      ...prev,
      selectedService: mapped.service,
      selectedPackage: mapped.pkg,
    }));
  }, [selectedService, selectionNonce]);

  useEffect(() => {
    if (!openContactNonce) return;
    setSubmitted(false);
    setError('');
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [openContactNonce]);

  const mailtoUrl = `mailto:${SITE.contact.email}?subject=${encodeURIComponent(
    'Project Inquiry -- Sutravia'
  )}`;

  async function handleContactSubmit() {
    setError('');
    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const phoneDigits = normalizeNationalPhoneDigits(
      form.phone,
      form.countryCode
    );
    if (form.countryCode === '+91' && !/^[6-9]\d{9}$/.test(phoneDigits)) {
      setError(
        'Enter a valid 10-digit Indian WhatsApp / mobile number starting with 6–9.'
      );
      return;
    }
    if (form.countryCode === '+1' && !/^\d{10}$/.test(phoneDigits)) {
      setError('Enter a valid 10-digit US phone / WhatsApp number.');
      return;
    }
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError('Please enter a valid WhatsApp / mobile number.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (form.projectRequirements.trim().length < 10) {
      setError(
        'Please describe your project requirements (at least 10 characters).'
      );
      return;
    }

    if (HAS_TURNSTILE_SITE_KEY && !captchaToken) {
      setError('Please complete the security verification check.');
      return;
    }

    const now = new Date();
    const submittedDate = now.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const submittedTime = now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    if (submitting) return;
    setSubmitting(true);
    try {
      await submitWhatsAppEnquiry({
        name: form.name.trim(),
        countryCode: form.countryCode,
        phone: phoneDigits,
        email: form.email.trim(),
        selectedService: form.selectedService,
        selectedPackage: form.selectedPackage,
        selectedPrice: priceSummary,
        projectRequirements: form.projectRequirements.trim(),
        additionalMessage: form.additionalMessage.trim(),
        submittedDate,
        submittedTime: `${submittedTime} IST`,
        website: form.website,
        captchaToken: captchaToken || 'dev-local-bypass',
      });
      setLastPaymentSummary(paymentNote);
      setLastSubmittedAt(`${submittedDate}, ${submittedTime} IST`);
      setSubmitted(true);
      setCaptchaResetCount((n) => n + 1);
      setForm({ ...initialFormState });
    } catch (err) {
      setCaptchaResetCount((n) => n + 1);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send enquiry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer
      id="contact"
      className="bg-[#0C0C0C] border-t border-[#D7E2EA]/15 px-5 sm:px-8 md:px-10 pt-20 sm:pt-28 pb-24 sm:pb-16 relative z-20"
    >
      <div className="max-w-6xl mx-auto">
        <FadeIn delay={0} y={40} className="text-center mb-12 sm:mb-16">
          <h2
            className="hero-heading font-black uppercase leading-none tracking-tight text-center"
            style={{ fontSize: 'clamp(2.6rem, 9.5vw, 128px)' }}
          >
            Let&apos;s Work Together
          </h2>

          <p className="text-[#D7E2EA]/80 font-light max-w-2xl mx-auto mt-5 text-sm sm:text-base md:text-lg leading-relaxed">
            {SITE.tagline}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
            <ContactButton href={mailtoUrl} label="Email Sutravia" />
          </div>
        </FadeIn>

        {/* Controlled Contact Card */}
        <FadeIn
          delay={0.1}
          y={30}
          className="max-w-3xl mx-auto rounded-[32px] border-2 border-[#D7E2EA]/25 bg-[#111111] p-6 sm:p-8 md:p-10 mb-20"
        >
          {bookingBanner ? (
            <div
              role="status"
              className="mb-6 rounded-2xl border border-[#14998F]/60 bg-[#14998F]/15 px-4 py-3 text-xs sm:text-sm text-[#D7E2EA] font-light leading-relaxed flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#14998F] shrink-0 mt-0.5" />
              <span>{bookingBanner}</span>
            </div>
          ) : null}

          {submitted ? (
            <div className="flex flex-col items-center text-center py-8 gap-4">
              <div className="w-12 h-12 rounded-full bg-[#14998F]/20 border border-[#14998F] flex items-center justify-center text-[#14998F]">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-[#D7E2EA] font-semibold uppercase tracking-wide text-xl">
                Enquiry Received!
              </h3>
              <p className="text-[#D7E2EA]/75 font-light max-w-md text-sm sm:text-base">
                Thanks for reaching out to {SITE.brandName}. {SITE.founder.name} has
                received your enquiry and will message you on WhatsApp or email shortly.
              </p>
              {lastSubmittedAt ? (
                <p className="text-[11px] text-[#D7E2EA]/50 tabular-nums">
                  Submitted on {lastSubmittedAt}
                </p>
              ) : null}
              {lastPaymentSummary ? (
                <p className="text-xs sm:text-sm text-[#D7E2EA]/65 font-light max-w-md rounded-2xl border border-[#D7E2EA]/15 bg-[#0C0C0C] px-4 py-2.5">
                  {lastPaymentSummary}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 rounded-full border-2 border-[#D7E2EA] text-[#D7E2EA] font-medium uppercase tracking-widest px-6 py-2.5 text-xs hover:bg-[#D7E2EA]/10 transition-colors"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              noValidate
              onFocus={() => wakeBackendHealth()}
              onSubmit={(e) => {
                e.preventDefault();
                void handleContactSubmit();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-5"
            >
              {/* Anti-bot honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-name"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Full Name
                </label>
                <input
                  ref={nameInputRef}
                  id="contact-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Rohan Mehta"
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-email"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Email Address / Gmail
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@gmail.com"
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-phone"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  WhatsApp / Mobile Number
                </label>
                <div className="flex items-stretch gap-2.5">
                  <select
                    aria-label="Country code"
                    value={form.countryCode}
                    onChange={(e) =>
                      setForm({ ...form, countryCode: e.target.value })
                    }
                    className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-3 py-3 text-sm text-[#D7E2EA] transition-colors shrink-0"
                  >
                    {COUNTRIES.map((c) => (
                      <option
                        key={c.code}
                        value={c.dialCode}
                        className="bg-[#0C0C0C]"
                      >
                        {c.flag} {c.dialCode}
                      </option>
                    ))}
                  </select>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="9876543210"
                    className="flex-1 min-w-0 rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-service"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Selected Service
                </label>
                <select
                  id="contact-service"
                  value={form.selectedService}
                  onChange={(e) =>
                    setForm({ ...form, selectedService: e.target.value })
                  }
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] transition-colors"
                >
                  {ENQUIRY_SERVICES.map((svc) => (
                    <option key={svc} value={svc} className="bg-[#0C0C0C]">
                      {svc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-package"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Selected Package &amp; Pricing
                </label>
                <select
                  id="contact-package"
                  value={form.selectedPackage}
                  onChange={(e) =>
                    setForm({ ...form, selectedPackage: e.target.value })
                  }
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] transition-colors"
                >
                  {ENQUIRY_PACKAGES.map((pkg) => {
                    const pkgPrice = getPlanPriceByOption(pkg, offerExpired);
                    return (
                      <option key={pkg} value={pkg} className="bg-[#0C0C0C]">
                        {pkgPrice !== null
                          ? `${pkg} (${formatINR(pkgPrice)})`
                          : pkg}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sm:col-span-2 -mt-2">
                <p className="text-xs sm:text-sm text-[#D7E2EA]/70 font-light tabular-nums">
                  {paymentNote}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-requirements"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Project Requirements
                </label>
                <textarea
                  id="contact-requirements"
                  rows={3}
                  required
                  value={form.projectRequirements}
                  onChange={(e) =>
                    setForm({ ...form, projectRequirements: e.target.value })
                  }
                  placeholder="Describe your website, AI automation, or ad creative requirements..."
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors resize-none"
                />
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-additional-message"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Additional Message (Optional)
                </label>
                <textarea
                  id="contact-additional-message"
                  rows={2}
                  value={form.additionalMessage}
                  onChange={(e) =>
                    setForm({ ...form, additionalMessage: e.target.value })
                  }
                  placeholder="Timeline, preferred contact time, or reference links..."
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <TurnstileWidget
                  onToken={setCaptchaToken}
                  onExpire={() => setCaptchaToken('')}
                  resetCounter={captchaResetCount}
                />
              </div>

              {error ? (
                <p
                  role="alert"
                  className="sm:col-span-2 text-xs sm:text-sm text-[#FF7A90]"
                >
                  {error}
                </p>
              ) : null}

              <div className="sm:col-span-2 flex justify-end pt-2">
                <ContactButton
                  type="submit"
                  disabled={submitting}
                  label={submitting ? 'Sending...' : 'Send Message'}
                />
              </div>
            </form>
          )}
        </FadeIn>

        {/* Footer Bottom Bar */}
        <div className="border-t border-[#D7E2EA]/15 pt-10 flex flex-col gap-8 md:pr-20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-3 max-w-sm">
              <a href="#" aria-label="Back to top">
                <Logo variant="full" iconClassName="h-10" />
              </a>
              <p className="text-xs sm:text-sm text-[#D7E2EA]/65 font-light leading-relaxed">
                {SITE.tagline}
              </p>
            </div>

            <nav aria-label="Footer navigation">
              <ul className="flex flex-wrap items-center gap-5 sm:gap-7">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-xs sm:text-sm uppercase tracking-wider text-[#D7E2EA]/80 hover:text-[#D7E2EA] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex items-center gap-3">
              <a
                href={SITE.contact.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sutravia on Instagram"
                className="w-10 h-10 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center text-[#D7E2EA] hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={SITE.contact.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sutravia on LinkedIn"
                className="w-10 h-10 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center text-[#D7E2EA] hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={SITE.contact.socials.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sutravia on YouTube"
                className="w-10 h-10 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center text-[#D7E2EA] hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={mailtoUrl}
                aria-label="Email Sutravia"
                className="w-10 h-10 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center text-[#D7E2EA] hover:border-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-[#D7E2EA]/50">
            <p>&copy; 2026 Sutravia. All rights reserved.</p>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="underline hover:text-[#D7E2EA] transition-colors"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
