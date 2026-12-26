import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Instagram,
  Linkedin,
  Mail,
  MessageSquare,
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
import { NAV_LINKS, SERVICE_PILLARS, SITE } from '../data/site';
import { submitLead, wakeBackendHealth } from '../lib/leads';

interface FormState {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  website: string;
}

interface PrefillVisitor {
  name: string;
  email: string;
  phone: string;
}

interface ContactFooterSectionProps {
  selectedService?: string;
  selectionNonce?: number;
  offerExpired?: boolean;
  prefillVisitor?: PrefillVisitor | null;
  bookingBanner?: string;
  onOpenPrivacy: () => void;
}

const initialFormState: FormState = {
  name: '',
  email: '',
  phone: '',
  service: SERVICE_PILLARS[0],
  message: '',
  website: '',
};

function getServicePaymentNote(service: string, offerExpired: boolean): string {
  const price = getPlanPriceByOption(service, offerExpired);
  if (price !== null) {
    return `Booking ${service}: pay ${formatINR(getAdvance(price))} (${ADVANCE_PERCENT}%) to start, ${formatINR(getBalance(price))} after completion.`;
  }
  if (service === 'Custom AI Automation / AI Agent') {
    return `Quote after we agree the scope. ${ADVANCE_PERCENT}% advance, the rest on completion.`;
  }
  return `${ADVANCE_PERCENT}% advance after we agree the scope, the rest on completion.`;
}

export function ContactFooterSection({
  selectedService,
  selectionNonce,
  offerExpired = false,
  prefillVisitor,
  bookingBanner,
  onOpenPrivacy,
}: ContactFooterSectionProps) {
  const [form, setForm] = useState<FormState>(() => ({
    ...initialFormState,
    name: prefillVisitor?.name ?? '',
    email: prefillVisitor?.email ?? '',
    phone: prefillVisitor?.phone ?? '',
  }));
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [lastPaymentSummary, setLastPaymentSummary] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetCount, setCaptchaResetCount] = useState(0);

  const paymentNote = getServicePaymentNote(form.service, offerExpired);

  useEffect(() => {
    if (!prefillVisitor) {
      setForm((prev) => ({ ...prev, name: '', email: '', phone: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      name: prefillVisitor.name || prev.name,
      email: prefillVisitor.email || prev.email,
      phone: prefillVisitor.phone || prev.phone,
    }));
  }, [prefillVisitor]);

  useEffect(() => {
    if (!selectedService) return;
    setSubmitted(false);
    setError('');
    setForm((prev) => ({ ...prev, service: selectedService }));
  }, [selectedService, selectionNonce]);

  const whatsappUrl = `https://wa.me/${SITE.contact.whatsappNumber}?text=${encodeURIComponent(
    'Hi Sutravia! I would like to discuss a project.'
  )}`;
  const mailtoUrl = `mailto:${SITE.contact.email}?subject=${encodeURIComponent(
    'Project Inquiry -- Sutravia'
  )}`;

  async function handleContactSubmit() {
    setError('');
    if (!form.name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.message.trim().length < 10) {
      setError('Please share a brief message (at least 10 characters).');
      return;
    }
    if (HAS_TURNSTILE_SITE_KEY && !captchaToken) {
      setError('Please complete the security verification check.');
      return;
    }

    const composedMessage = `[Service: ${form.service}] ${form.message.trim()} (${paymentNote})`.slice(0, 2000);

    setSubmitting(true);
    try {
      await submitLead({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        message: composedMessage,
        website: form.website,
        captchaToken: captchaToken || 'dev-local-bypass',
        source: 'contact-form',
      });
      setLastPaymentSummary(paymentNote);
      setSubmitted(true);
      setCaptchaResetCount((n) => n + 1);
      setForm({
        ...initialFormState,
        name: prefillVisitor?.name ?? '',
        email: prefillVisitor?.email ?? '',
        phone: prefillVisitor?.phone ?? '',
      });
    } catch (err) {
      setCaptchaResetCount((n) => n + 1);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send message. Please try again.'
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
            <ContactButton href={mailtoUrl} label="Contact Me" />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#D7E2EA] text-[#D7E2EA] font-medium uppercase tracking-widest px-8 py-3 sm:px-10 sm:py-3.5 text-xs sm:text-sm md:text-base hover:bg-[#D7E2EA]/10 transition-colors duration-200 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              WhatsApp
            </a>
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
                Message Received!
              </h3>
              <p className="text-[#D7E2EA]/75 font-light max-w-md text-sm sm:text-base">
                Thanks for reaching out to {SITE.brandName}. {SITE.founder.name} will
                review your brief and reply shortly.
              </p>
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
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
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
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@company.com"
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-phone"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Phone / WhatsApp (Optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 9876543210"
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] placeholder:text-[#D7E2EA]/35 transition-colors tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-service"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Service Needed
                </label>
                <select
                  id="contact-service"
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                  className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] outline-none px-4 py-3 text-sm text-[#D7E2EA] transition-colors"
                >
                  {SERVICE_PILLARS.map((pillar) => (
                    <option key={pillar} value={pillar} className="bg-[#0C0C0C]">
                      {pillar}
                    </option>
                  ))}
                </select>
                <p className="text-xs sm:text-sm text-[#D7E2EA]/70 font-light pt-0.5 tabular-nums">
                  {paymentNote}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label
                  htmlFor="contact-message"
                  className="text-xs uppercase tracking-widest text-[#D7E2EA]/70 font-medium"
                >
                  Project Details
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your website, AI automation, or ad creative goals..."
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
