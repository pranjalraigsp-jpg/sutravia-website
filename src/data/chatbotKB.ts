import { REFUND_INVOICE_CHAT_REPLY } from './payment';
import {
  formatINR,
  getAdvance,
  getBalance,
  PRICING_ADDON,
  PRICING_PLANS,
} from './pricing';
import { SITE } from './site';

export interface ChatbotKBEntry {
  id: string;
  keywords: string[];
  reply: string;
  triggersLeadCapture?: boolean;
}

export const CHATBOT_WELCOME_MESSAGE =
  "Hi! 👋 I'm Sutravia's assistant. Ask me about our websites, AI automation, AI agents or AI ad creatives.";

export function getPersonalizedWelcomeMessage(visitorName?: string): string {
  const trimmed = visitorName?.trim();
  if (!trimmed) return CHATBOT_WELCOME_MESSAGE;
  const firstName = trimmed.split(/\s+/)[0];
  return `Hi ${firstName}! 👋 I'm Sutravia's assistant. Ask me about our websites, AI automation, AI agents or AI ad creatives.`;
}

export const CHATBOT_FALLBACK_MESSAGE =
  "I'm not sure about that. Want me to connect you with the founder?";

export const QUICK_REPLY_CHIPS = [
  'Website Development',
  'AI Automation',
  'AI Agents',
  'AI UGC & CGI Ads',
  'Pricing',
  'Talk to a human',
] as const;

function getPrice(id: string, offerExpired: boolean): number {
  const plan = PRICING_PLANS.find((p) => p.id === id);
  if (!plan) return 0;
  return offerExpired ? plan.originalPrice : plan.discountedPrice;
}

export function buildChatbotKB(offerExpired = false): ChatbotKBEntry[] {
  const basicPrice = getPrice('basic', offerExpired);
  const standardPrice = getPrice('standard', offerExpired);
  const premiumPrice = getPrice('premium', offerExpired);
  const addonPrice = offerExpired
    ? PRICING_ADDON.originalPrice
    : PRICING_ADDON.discountedPrice;

  const standardAdvance = formatINR(getAdvance(standardPrice));
  const standardBalance = formatINR(getBalance(standardPrice));

  return [
    {
      id: 'refund-invoice',
      keywords: [
        'refund',
        'refunds',
        'cancel',
        'cancellation',
        'invoice',
        'invoices',
        'gst',
      ],
      reply: REFUND_INVOICE_CHAT_REPLY,
    },
    {
      id: 'payment',
      keywords: ['how to pay', 'payment', 'advance', '40%', 'pay'],
      reply: `You pay 40% to start the work, and the remaining 60% after the work is completed and before the final handover. On the Standard plan that is ${standardAdvance} to start and ${standardBalance} after completion.`,
    },
    {
      id: 'logo',
      keywords: ['logo design', 'free logo', 'logo'],
      reply:
        'Logo design is available as a separate paid service. Share your details and the founder will send a quote.',
    },
    {
      id: 'ugc-cgi-price',
      keywords: [
        'ugc/cgi ads price',
        'ugc ads price',
        'cgi ads price',
        'ads price',
        'ad price',
        'video price',
        'videos price',
        '10 videos',
      ],
      reply: `Our AI UGC & CGI Ads add-on is 10 videos for ${formatINR(addonPrice)} (normally ${formatINR(PRICING_ADDON.originalPrice)}, ${formatINR(PRICING_ADDON.perVideoPrice)} per video) and can be added to any plan. Share your name and WhatsApp number if you want to add it to your project!`,
      triggersLeadCapture: true,
    },
    {
      id: 'whatsapp-automation',
      keywords: [
        'whatsapp automation',
        'whatsapp agent',
        'whatsapp ai',
        'whatsapp bot',
        'whatsapp',
      ],
      reply: `Standard (${formatINR(standardPrice)}) and Premium (${formatINR(premiumPrice)}) include a WhatsApp AI agent & automation (automatic WhatsApp messages and replies, setup FREE with the plan). Need a bigger or custom workflow automation? Tell us your requirements and we will quote it by scope of work.`,
    },
    {
      id: 'hosting-domain',
      keywords: [
        'hosting and domain',
        'hosting',
        'domain',
        'free domain',
        'free hosting',
      ],
      reply: `Both our Standard (${formatINR(standardPrice)}) and Premium (${formatINR(premiumPrice)}) plans include 1 year of hosting FREE and 1 year of domain FREE!`,
    },
    {
      id: 'customizations',
      keywords: [
        'customizations',
        'customization',
        'customise',
        'customize',
        'revisions',
      ],
      reply: `Basic (${formatINR(basicPrice)}) includes 3 customizations. Standard (${formatINR(standardPrice)}) and Premium (${formatINR(premiumPrice)}) include 6 FREE customizations (which can be used 6 times).`,
    },
    {
      id: 'chatbot',
      keywords: ['ai chatbot', 'website chatbot', 'chatbot'],
      reply: `Our Standard (${formatINR(standardPrice)}) and Premium (${formatINR(premiumPrice)}) plans include an AI chatbot on your website (answering visitor queries and capturing leads 24/7), plus a WhatsApp AI agent & automation.`,
    },
    {
      id: 'pricing',
      keywords: [
        'price',
        'pricing',
        'cost',
        'quote',
        'budget',
        'rate',
        'charges',
        'how much',
        'hire',
        'project',
      ],
      reply: `Our plans start at ${formatINR(basicPrice)} (Basic), ${formatINR(standardPrice)} (Standard) and ${formatINR(premiumPrice)} (Premium). Standard and Premium include a website chatbot, WhatsApp AI agent and automation, 6 free customizations and 1 year free hosting and domain. Standard has up to 10 pages, Premium has 10+ pages. Logo design is a separate paid service. Custom automations and AI agents are priced by scope of work. AI UGC & CGI ads: 10 videos for ${formatINR(addonPrice)}. Start with just 40%, the rest after completion.`,
      triggersLeadCapture: true,
    },
    {
      id: 'website',
      keywords: [
        'website',
        'web',
        'landing page',
        'web app',
        'ui',
        'ux',
        'design',
        'site',
      ],
      reply: `We build fast, responsive, conversion-focused websites and web apps—from our Basic plan (${formatINR(basicPrice)}) to up-to-10-page Standard (${formatINR(standardPrice)}) and 10+-page Premium (${formatINR(premiumPrice)}) packages. Want a custom quote for your website?`,
    },
    {
      id: 'automation',
      keywords: [
        'automation',
        'automate',
        'workflow',
        'crm',
        'email',
        'zapier',
        'make',
        'n8n',
      ],
      reply:
        'Standard and Premium plans include bundled WhatsApp AI agent & automation setup FREE. If you need a bigger custom AI automation (CRM, email, reporting, or multi-step pipelines), pricing depends on scope of work—click "Get a Quote" or share your requirements!',
    },
    {
      id: 'agents',
      keywords: ['agent', 'agents', 'bot', 'voice', 'support', 'appointment', 'booking'],
      reply:
        'Standard and Premium include a website AI chatbot and a WhatsApp AI agent & automation, and we also build custom AI agents scoped to your exact business workflows.',
    },
    {
      id: 'ads',
      keywords: [
        'ugc',
        'cgi',
        'ad',
        'ads',
        'creative',
        'creatives',
        'video',
        'avatar',
        'reel',
        'reels',
        'social',
      ],
      reply: `We create scroll-stopping AI UGC video ads with realistic avatars & voices, plus cinematic CGI product animations and social media reels. Our AI UGC & CGI Ads add-on gives you 10 videos for ${formatINR(addonPrice)} (normally ${formatINR(PRICING_ADDON.originalPrice)}), and can be added to any plan.`,
    },
    ...CHATBOT_KB_STATIC,
  ];
}

const CHATBOT_KB_STATIC: ChatbotKBEntry[] = [
  {
    id: 'timeline',
    keywords: ['time', 'timeline', 'long', 'fast', 'days', 'weeks', 'delivery', 'turnaround'],
    reply:
      'Most AI UGC/CGI ad packs are delivered in 3–5 days, AI agents & workflow automations in 1–2 weeks, and custom websites in 2–4 weeks depending on scope.',
  },
  {
    id: 'process',
    keywords: ['process', 'how it works', 'steps', 'start', 'begin', 'onboard'],
    reply:
      'Our process is simple: (1) Quick discovery chat on your goals, (2) Scope, timeline & fixed quote, (3) Design/build with weekly check-ins, and (4) Launch + post-delivery support.',
  },
  {
    id: 'stack',
    keywords: ['tech', 'stack', 'react', 'typescript', 'ai', 'tools', 'framework'],
    reply:
      'We build web experiences with React, TypeScript, Next.js/Vite, Tailwind CSS & Framer Motion, and power AI automations with modern LLMs, n8n/Make, custom APIs, WhatsApp Business, and leading AI video/CGI pipelines.',
  },
  {
    id: 'support',
    keywords: ['support', 'maintenance', 'after', 'help', 'updates', 'care'],
    reply:
      'Yes! Every delivery includes handover training plus post-launch support so your website, AI agents, and workflows keep running smoothly as you scale.',
  },
  {
    id: 'location',
    keywords: ['location', 'where', 'india', 'usa', 'us', 'contact', 'email', 'founder', 'pranjal'],
    reply: `Sutravia is founded by ${SITE.founder.name} and serves clients across India and the USA. You can reach us anytime at ${SITE.contact.email} or submit the Contact Form below and ${SITE.founder.name} will reply directly.`,
  },
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening'],
    reply:
      "Hey there! Welcome to Sutravia. Whether you need a high-converting website, AI automation & agents, or AI UGC/CGI ads, I'm here to help. What are you looking to build?",
  },
];

export function matchLocalKB(
  input: string,
  offerExpired = false
): {
  reply: string;
  triggersLeadCapture: boolean;
  isFallback: boolean;
} {
  const normalized = input.toLowerCase().trim();
  const entries = buildChatbotKB(offerExpired);
  for (const entry of entries) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return {
        reply: entry.reply,
        triggersLeadCapture: Boolean(entry.triggersLeadCapture),
        isFallback: false,
      };
    }
  }
  return {
    reply: CHATBOT_FALLBACK_MESSAGE,
    triggersLeadCapture: false,
    isFallback: true,
  };
}
