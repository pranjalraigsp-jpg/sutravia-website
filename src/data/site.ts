import { assetUrl } from '../utils/assetPath';
import { ABOUT_STATS } from './stats';

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface ServiceItem {
  number: string;
  title: string;
  description: string;
}

export const SITE = {
  brandName: 'Sutravia',
  hindiName: 'सुत्रविया',
  tagline:
    'We build websites, AI agents and scroll-stopping AI content that grows your business.',
  heroSubtext:
    'Websites, AI agents & AI ad creatives, built to make your brand unforgettable',
  founder: {
    // TODO: add surname if needed
    name: 'Pranjal',
    role: 'Founder & Creative Technologist',
    photoSrc: assetUrl('/assets/pranjal_photo_natural_hair_transparent.png'),
    photoAlt: 'Pranjal, Founder of Sutravia',
  },
  logo: {
    src: assetUrl('/assets/sutravia-logo.png'),
    alt: 'Sutravia logo',
  },
  contact: {
    // TODO: Replace with your real business email address
    email: 'hello@sutravia.com',
    // Private WhatsApp Business number is kept strictly on the backend / n8n (never in frontend code)
    // TODO: Replace with your real social profile URLs
    socials: {
      instagram: 'https://instagram.com/sutravia',
      linkedin: 'https://linkedin.com/company/sutravia',
      youtube: 'https://youtube.com/@sutravia',
    },
  },
  aboutStats: ABOUT_STATS,
} as const;

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Price', href: '#pricing' },
  { label: 'Projects', href: '#projects' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Contact', href: '#contact' },
];

export const ABOUT_CORNER_IMAGES = [
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/moon_icon.11395d36.png',
    alt: 'Decorative 3D moon sculpture',
    className:
      'w-[120px] sm:w-[160px] md:w-[210px] top-[4%] left-[1%] sm:left-[2%] md:left-[4%]',
    delay: 0.1,
    x: -80,
    y: 0,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/p59_1.4659672e.png',
    alt: 'Decorative 3D abstract object',
    className:
      'w-[100px] sm:w-[140px] md:w-[180px] bottom-[8%] left-[3%] sm:left-[6%] md:left-[10%]',
    delay: 0.25,
    x: -80,
    y: 0,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/lego_icon-1.703bb594.png',
    alt: 'Decorative 3D block icon',
    className:
      'w-[120px] sm:w-[160px] md:w-[210px] top-[4%] right-[1%] sm:right-[2%] md:right-[4%]',
    delay: 0.15,
    x: 80,
    y: 0,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/Group_134-1.2e04f3ce.png',
    alt: 'Decorative 3D geometric group',
    className:
      'w-[130px] sm:w-[170px] md:w-[220px] bottom-[8%] right-[3%] sm:right-[6%] md:right-[10%]',
    delay: 0.3,
    x: 80,
    y: 0,
  },
] as const;

export const SERVICES: ServiceItem[] = [
  {
    number: '01',
    title: 'Website Development',
    description:
      'Premium, lightning-fast websites and web apps built with modern technology, focused on clean UI, smooth UX and conversions.',
  },
  {
    number: '02',
    title: 'AI Automation',
    description:
      'Automate repetitive business work, from lead capture and CRM updates to WhatsApp, email and reporting, so your team saves hours every week.',
  },
  {
    number: '03',
    title: 'AI Agents & Chatbots',
    description:
      'Custom AI agents and chatbots that answer customer queries, qualify leads and book calls 24/7, trained on your business data.',
  },
  {
    number: '04',
    title: 'AI UGC Ads',
    description:
      'Authentic-looking AI UGC videos with realistic avatars and voices that make social ads feel real and convert better.',
  },
  {
    number: '05',
    title: 'CGI Product Ads',
    description:
      'Cinematic CGI visuals and product animations that make your product look premium, with no expensive shoot needed.',
  },
  {
    number: '06',
    title: 'Brand & Social Content',
    description:
      'Reels, shorts and brand visuals created with AI to keep your social media active, consistent and on-brand.',
  },
];

export const SERVICE_PILLARS = [
  'Basic',
  'Standard',
  'Premium',
  'UGC & CGI Ads Add-on',
  'Custom AI Automation / AI Agent',
  'Website Development',
  'AI Agents & Chatbots',
] as const;

export const ENQUIRY_SERVICES = [
  'Website Development',
  'AI Automation',
  'AI Agents & Chatbots',
  'AI UGC Ads',
  'CGI Product Ads',
  'Brand & Social Content',
] as const;

export const ENQUIRY_PACKAGES = [
  'Basic',
  'Standard',
  'Premium',
  'UGC & CGI Ads Add-on',
  'Custom Quote (Scope-Based)',
] as const;

export interface CountryOption {
  code: 'IN' | 'US';
  dialCode: '+91' | '+1';
  label: string;
  flag: string;
}

export const COUNTRIES: readonly CountryOption[] = [
  { code: 'IN', dialCode: '+91', label: 'India', flag: '🇮🇳' },
  { code: 'US', dialCode: '+1', label: 'USA', flag: '🇺🇸' },
];
