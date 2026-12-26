export interface PricingPlan {
  id: string;
  name: string;
  contactOption: string;
  originalPrice: number;
  discountedPrice: number;
  popular?: boolean;
  features: string[];
  note?: string;
  // TODO: owner can add a public payment URL (e.g. Razorpay, Cashfree, or UPI link)
  advancePaymentLink?: string;
}

export interface PricingAddon {
  id: string;
  title: string;
  contactOption: string;
  videoCount: number;
  perVideoPrice: number;
  originalPrice: number;
  discountedPrice: number;
  subtext: string;
  buttonLabel: string;
  // TODO: owner can add a public payment URL (e.g. Razorpay, Cashfree, or UPI link)
  advancePaymentLink?: string;
}

export interface CustomQuoteAddon {
  id: string;
  title: string;
  description: string;
  contactOption: string;
  buttonLabel: string;
}

export const ADVANCE_PERCENT = 40;

export interface BookableItem {
  name: string;
  contactOption: string;
  originalPrice: number;
  discountedPrice: number;
  advancePaymentLink?: string;
}

export function getBookableItemByOption(
  contactOption: string
): BookableItem | null {
  const plan = PRICING_PLANS.find((p) => p.contactOption === contactOption);
  if (plan) {
    return {
      name: plan.name,
      contactOption: plan.contactOption,
      originalPrice: plan.originalPrice,
      discountedPrice: plan.discountedPrice,
      advancePaymentLink: plan.advancePaymentLink,
    };
  }
  if (PRICING_ADDON.contactOption === contactOption) {
    return {
      name: PRICING_ADDON.title,
      contactOption: PRICING_ADDON.contactOption,
      originalPrice: PRICING_ADDON.originalPrice,
      discountedPrice: PRICING_ADDON.discountedPrice,
      advancePaymentLink: PRICING_ADDON.advancePaymentLink,
    };
  }
  return null;
}

export function getAdvance(price: number): number {
  return Math.round((price * ADVANCE_PERCENT) / 100);
}

export function getBalance(price: number): number {
  return price - getAdvance(price);
}

export function calculateDiscountPercent(
  originalPrice: number,
  discountedPrice: number
): number {
  if (originalPrice <= 0 || discountedPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getPlanPriceByOption(
  contactOption: string,
  offerExpired: boolean
): number | null {
  const plan = PRICING_PLANS.find((p) => p.contactOption === contactOption);
  if (plan) {
    return offerExpired ? plan.originalPrice : plan.discountedPrice;
  }
  if (PRICING_ADDON.contactOption === contactOption) {
    return offerExpired
      ? PRICING_ADDON.originalPrice
      : PRICING_ADDON.discountedPrice;
  }
  return null;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    contactOption: 'Basic',
    originalPrice: 8999,
    discountedPrice: 8099,
    popular: false,
    features: [
      'Website only (no extra services)',
      '3 customizations',
      'Fully responsive design',
      'Basic SEO setup',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    contactOption: 'Standard',
    originalPrice: 14999,
    discountedPrice: 13499,
    popular: true,
    features: [
      '1 year hosting FREE',
      '1 year domain FREE',
      '6 FREE customizations (can be used 6 times)',
      'Up to 10 pages',
      'AI chatbot on your website (answers visitor queries, captures leads)',
      'WhatsApp AI agent & automation: automatic WhatsApp messages and replies (setup FREE with this plan)',
      '24/7 customer service',
    ],
    // TODO: owner to confirm
    note: 'WhatsApp/Meta message charges, if any, are billed separately by Meta.',
  },
  {
    id: 'premium',
    name: 'Premium',
    contactOption: 'Premium',
    originalPrice: 19999,
    discountedPrice: 17999,
    popular: false,
    // TODO: owner to confirm page counts and the Premium extras
    features: [
      'Everything in Standard (1 year hosting + domain free, 6 free customizations, website chatbot, WhatsApp AI agent & automation, 24/7 customer service)',
      'Premium custom UI/UX design',
      '10+ pages',
      'Advanced SEO + analytics setup',
      'Priority 24/7 customer service',
    ],
    // TODO: owner to confirm
    note: 'WhatsApp/Meta message charges, if any, are billed separately by Meta.',
  },
];

// TODO: owner can add a price later
export const LOGO_PAID_NOTE =
  'Logo design is available as a separate paid service. Ask us for a quote.';

// TODO: owner to confirm video length and revisions
export const PRICING_ADDON: PricingAddon = {
  id: 'ugc-cgi-addon',
  title: 'Add-on: AI UGC & CGI Ads',
  contactOption: 'UGC & CGI Ads Add-on',
  videoCount: 10,
  perVideoPrice: 200,
  originalPrice: 2000,
  discountedPrice: 1500,
  subtext: '10 videos. Can be added to any plan.',
  buttonLabel: 'Add 10 videos',
};

export const CUSTOM_AUTOMATION_ADDON: CustomQuoteAddon = {
  id: 'custom-ai-automation-addon',
  title: 'Custom AI Automation & AI Agents',
  description:
    "Need a bigger automation or a custom AI agent? Pricing depends on the scope of work. Tell us what you need and we'll send a quote.",
  contactOption: 'Custom AI Automation / AI Agent',
  buttonLabel: 'Get a Quote',
};
