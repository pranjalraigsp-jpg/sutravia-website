import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Rocket,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ContactButton } from '../components/ContactButton';
import { FadeIn } from '../components/FadeIn';
import { OfferTimer } from '../components/OfferTimer';
import {
  PAYMENT_STEPS,
  PAYMENT_TERMS,
  PaymentStepIcon,
} from '../data/payment';
import {
  ADVANCE_PERCENT,
  calculateDiscountPercent,
  CUSTOM_AUTOMATION_ADDON,
  formatINR,
  getAdvance,
  getBalance,
  LOGO_PAID_NOTE,
  PRICING_ADDON,
  PRICING_PLANS,
} from '../data/pricing';

interface PricingSectionProps {
  onBookItem: (option: string) => void;
  onSelectQuote: (option: string) => void;
  offerExpired: boolean;
  formattedTime: string;
}

function StepIcon({ icon }: { icon: PaymentStepIcon }) {
  if (icon === 'wallet') return <Wallet className="w-5 h-5" />;
  if (icon === 'build') return <Rocket className="w-5 h-5" />;
  return <BadgeCheck className="w-5 h-5" />;
}

export function PricingSection({
  onBookItem,
  onSelectQuote,
  offerExpired,
  formattedTime,
}: PricingSectionProps) {
  const [termsOpen, setTermsOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const addonDiscount = calculateDiscountPercent(
    PRICING_ADDON.originalPrice,
    PRICING_ADDON.discountedPrice
  );
  const addonActivePrice = offerExpired
    ? PRICING_ADDON.originalPrice
    : PRICING_ADDON.discountedPrice;

  const standardPlan =
    PRICING_PLANS.find((p) => p.id === 'standard') ?? PRICING_PLANS[1];
  const standardShownPrice = offerExpired
    ? standardPlan.originalPrice
    : standardPlan.discountedPrice;

  return (
    <section
      id="pricing"
      className="bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32 relative z-20"
    >
      <div className="max-w-6xl mx-auto">
        <FadeIn delay={0} y={40} className="text-center mb-10 sm:mb-14">
          <h2
            className="hero-heading font-black uppercase leading-none tracking-tight text-center"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            Pricing
          </h2>
          <p className="text-[#D7E2EA] font-light uppercase tracking-wide text-sm sm:text-base md:text-lg mt-4">
            Transparent plans built to grow your business
          </p>
        </FadeIn>

        {/* 15-Minute Sticky Offer Timer */}
        <OfferTimer
          formattedTime={formattedTime}
          offerExpired={offerExpired}
        />

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {PRICING_PLANS.map((plan, i) => {
            const discountPercent = calculateDiscountPercent(
              plan.originalPrice,
              plan.discountedPrice
            );
            const activePrice = offerExpired
              ? plan.originalPrice
              : plan.discountedPrice;
            const advanceAmount = getAdvance(activePrice);

            return (
              <FadeIn
                key={plan.id}
                delay={i * 0.1}
                y={30}
                className={`relative flex flex-col justify-between rounded-[32px] border-2 bg-[#0C0C0C] p-8 transition-colors duration-200 ${
                  plan.popular
                    ? 'mt-4 lg:mt-0 border-[#B600A8]/80 hover:border-[#D7E2EA]'
                    : 'border-[#D7E2EA]/30 hover:border-[#D7E2EA]'
                }`}
                style={
                  plan.popular
                    ? {
                        boxShadow:
                          '0 0 42px rgba(182, 0, 168, 0.25), 0 0 22px rgba(118, 33, 176, 0.28)',
                      }
                    : undefined
                }
              >
                {plan.popular ? (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="sutravia-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-widest text-white border border-white/70 whitespace-nowrap">
                      <Sparkles className="w-3.5 h-3.5" />
                      Most Popular
                    </span>
                  </div>
                ) : null}

                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-[#D7E2EA] font-semibold uppercase tracking-wider text-xl sm:text-2xl">
                      {plan.name}
                    </h3>

                    {!offerExpired && discountPercent > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-[#7a0010] border border-[#ff2d3d] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white whitespace-nowrap">
                        {discountPercent}% OFF
                      </span>
                    ) : null}
                  </div>

                  {/* Price Block */}
                  <div className="mb-6 pb-6 border-b border-[#D7E2EA]/15">
                    {!offerExpired ? (
                      <p className="text-[#D7E2EA]/50 line-through text-lg font-normal tabular-nums">
                        {formatINR(plan.originalPrice)}
                      </p>
                    ) : null}

                    <p className="text-white font-black leading-none tracking-tight text-4xl sm:text-5xl tabular-nums mt-1">
                      {formatINR(activePrice)}
                    </p>

                    <p className="text-[#D7E2EA] font-light text-xs sm:text-sm mt-3 leading-snug">
                      Start with just{' '}
                      <span className="font-medium tabular-nums">
                        {formatINR(advanceAmount)}
                      </span>{' '}
                      ({ADVANCE_PERCENT}%). Pay the rest after completion.
                    </p>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-sm sm:text-base text-[#D7E2EA]/90 font-light leading-relaxed"
                      >
                        <span className="mt-1 w-5 h-5 rounded-full bg-[#D7E2EA]/10 border border-[#D7E2EA]/30 flex items-center justify-center shrink-0 text-[#D7E2EA]">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.note ? (
                    <p className="mt-5 text-xs text-[#D7E2EA]/55 font-light leading-relaxed">
                      {plan.note}
                    </p>
                  ) : null}
                </div>

                <div className="mt-8 pt-6 border-t border-[#D7E2EA]/15 flex justify-center">
                  <ContactButton
                    type="button"
                    label={`Book ${plan.name}`}
                    onClick={() => onBookItem(plan.contactOption)}
                    className="w-full"
                  />
                </div>
              </FadeIn>
            );
          })}
        </div>

        {/* Logo Paid Service Note */}
        <p className="text-center text-xs sm:text-sm text-[#D7E2EA]/60 font-light mt-6">
          {LOGO_PAID_NOTE}
        </p>

        {/* Add-on Card 1: AI UGC & CGI Ads (affected by OfferTimer) */}
        <FadeIn
          delay={0.3}
          y={30}
          className="mt-8 rounded-[32px] border-2 border-[#D7E2EA]/30 hover:border-[#D7E2EA] transition-colors duration-200 bg-[#0C0C0C] p-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[#D7E2EA] font-semibold uppercase tracking-wider text-xl sm:text-2xl">
                  {PRICING_ADDON.title}
                </h3>

                {!offerExpired && addonDiscount > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-[#7a0010] border border-[#ff2d3d] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white whitespace-nowrap">
                    {addonDiscount}% OFF
                  </span>
                ) : null}
              </div>

              <p className="text-[#D7E2EA]/75 font-light text-sm sm:text-base">
                {PRICING_ADDON.subtext}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="sm:text-right">
                {!offerExpired ? (
                  <p className="text-[#D7E2EA]/50 text-sm sm:text-base tabular-nums">
                    <span className="line-through">
                      {formatINR(PRICING_ADDON.originalPrice)}
                    </span>{' '}
                    <span className="text-[#D7E2EA]/45">
                      ({formatINR(PRICING_ADDON.perVideoPrice)} per video)
                    </span>
                  </p>
                ) : (
                  <p className="text-[#D7E2EA]/60 text-sm tabular-nums">
                    {PRICING_ADDON.videoCount} videos (
                    {formatINR(PRICING_ADDON.perVideoPrice)} per video)
                  </p>
                )}

                <p className="text-white font-black leading-none tracking-tight text-4xl sm:text-5xl tabular-nums mt-1">
                  {formatINR(addonActivePrice)}
                </p>

                <p className="text-[#D7E2EA] font-light text-xs sm:text-sm mt-2">
                  Start with just{' '}
                  <span className="font-medium tabular-nums">
                    {formatINR(getAdvance(addonActivePrice))}
                  </span>{' '}
                  ({ADVANCE_PERCENT}%). Pay the rest after completion.
                </p>
              </div>

              <div className="shrink-0">
                <ContactButton
                  type="button"
                  label={PRICING_ADDON.buttonLabel}
                  onClick={() => onBookItem(PRICING_ADDON.contactOption)}
                />
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Add-on Card 2: Custom AI Automation & AI Agents (no price, not affected by timer) */}
        <FadeIn
          delay={0.4}
          y={30}
          className="mt-6 rounded-[32px] border-2 border-[#D7E2EA]/30 hover:border-[#D7E2EA] transition-colors duration-200 bg-[#0C0C0C] p-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <h3 className="text-[#D7E2EA] font-semibold uppercase tracking-wider text-xl sm:text-2xl">
                {CUSTOM_AUTOMATION_ADDON.title}
              </h3>
              <p className="text-[#D7E2EA]/75 font-light text-sm sm:text-base leading-relaxed">
                {CUSTOM_AUTOMATION_ADDON.description}
              </p>
              <p className="text-[#D7E2EA] font-light text-xs sm:text-sm pt-1">
                {ADVANCE_PERCENT}% advance after we agree the scope. The rest on
                completion.
              </p>
            </div>

            <div className="shrink-0">
              <ContactButton
                type="button"
                label={CUSTOM_AUTOMATION_ADDON.buttonLabel}
                onClick={() =>
                  onSelectQuote(CUSTOM_AUTOMATION_ADDON.contactOption)
                }
              />
            </div>
          </div>
        </FadeIn>

        {/* HOW PAYMENT WORKS Strip */}
        <div className="mt-16 sm:mt-20 pt-12 sm:pt-14 border-t border-[#D7E2EA]/15">
          <FadeIn delay={0} y={24} className="text-center mb-10">
            <p className="text-[#D7E2EA]/70 font-medium uppercase tracking-widest text-xs sm:text-sm">
              Simple, safe payment
            </p>
            <h3
              className="text-[#D7E2EA] font-medium uppercase tracking-wide mt-2"
              style={{ fontSize: 'clamp(1.4rem, 3vw, 2.2rem)' }}
            >
              How payment works
            </h3>
          </FadeIn>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 lg:gap-3 items-stretch">
            {PAYMENT_STEPS.map((step, i) => (
              <div key={step.number} className="contents">
                <FadeIn
                  delay={i * 0.1}
                  y={24}
                  className="h-full rounded-[32px] border-2 border-[#D7E2EA]/30 hover:border-[#D7E2EA] transition-colors duration-200 bg-[#0C0C0C] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-black text-3xl sm:text-4xl leading-none text-[#D7E2EA] select-none">
                      {step.number}
                    </span>
                    <span className="w-10 h-10 rounded-full border border-[#D7E2EA]/30 bg-[#141414] flex items-center justify-center text-[#D7E2EA]">
                      <StepIcon icon={step.icon} />
                    </span>
                  </div>

                  <div>
                    <h4 className="text-[#D7E2EA] font-medium uppercase tracking-wide text-base sm:text-lg">
                      {step.title}
                    </h4>
                    <p className="text-[#D7E2EA]/75 font-light text-sm leading-relaxed mt-1.5">
                      {step.description}
                    </p>
                  </div>
                </FadeIn>

                {i < PAYMENT_STEPS.length - 1 ? (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center px-1"
                  >
                    <div className="w-6 border-t-2 border-dotted border-[#D7E2EA]/35" />
                    <ChevronRight className="w-4 h-4 text-[#D7E2EA]/50 -ml-1" />
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <p className="text-center text-xs sm:text-sm text-[#D7E2EA]/65 font-light mt-6 tabular-nums">
            Example: on the {standardPlan.name} plan you pay{' '}
            <span className="text-[#D7E2EA] font-medium">
              {formatINR(getAdvance(standardShownPrice))}
            </span>{' '}
            to start and{' '}
            <span className="text-[#D7E2EA] font-medium">
              {formatINR(getBalance(standardShownPrice))}
            </span>{' '}
            after completion.
          </p>

          {/* Collapsible Payment Terms Accordion */}
          <div className="max-w-3xl mx-auto mt-6">
            <div className="rounded-2xl border border-[#D7E2EA]/25 bg-[#101010] overflow-hidden">
              <button
                type="button"
                aria-expanded={termsOpen}
                aria-controls="payment-terms-panel"
                onClick={() => setTermsOpen((open) => !open)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left text-xs sm:text-sm font-medium uppercase tracking-wider text-[#D7E2EA] hover:bg-[#D7E2EA]/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7E2EA]"
              >
                <span>Payment terms</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#D7E2EA]/80 transition-transform duration-200 ${
                    termsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {termsOpen ? (
                  <motion.div
                    id="payment-terms-panel"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { height: 0, opacity: 0 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { height: 'auto', opacity: 1 }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
                    className="overflow-hidden"
                  >
                    <ul className="px-5 pb-5 pt-2 border-t border-[#D7E2EA]/10 space-y-2.5 text-xs sm:text-sm text-[#D7E2EA]/75 font-light leading-relaxed">
                      {PAYMENT_TERMS.map((term) => (
                        <li key={term} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 w-1.5 h-1.5 rounded-full bg-[#D7E2EA]/50 shrink-0"
                          />
                          <span>{term}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
