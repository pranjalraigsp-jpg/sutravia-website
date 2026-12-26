import { assetUrl } from '../utils/assetPath';

export type AdGroup = 'ugc-cgi' | 'automation';
export type AdCategory = 'AI UGC' | 'CGI AD' | 'AI AGENT' | 'AUTOMATION';
export type AdOrientation = 'portrait' | 'landscape';

export interface AdItem {
  slug: string;
  group: AdGroup;
  title: string;
  category: AdCategory;
  orientation: AdOrientation;
  mp4: string;
  poster: string;
  alt: string;
  available: boolean;
}

// TODO: Titles and categories below are placeholders—update, rename, or add new slots
// by dropping processed MP4 files + JPG posters into /public/videos/ads/ or /public/videos/automation/.
export const ADS: AdItem[] = [
  // Group 1: AI UGC & CGI Ads
  {
    slug: 'ad-01-particle-assembly',
    group: 'ugc-cgi',
    // TODO: owner to confirm final title & category
    title: 'Golden Particle Reveal',
    category: 'CGI AD',
    orientation: 'portrait',
    mp4: assetUrl('/videos/ads/ad-01-particle-assembly.mp4'),
    poster: assetUrl('/videos/ads/ad-01-particle-assembly.jpg'),
    alt: 'AI-generated CGI golden particle assembly vertical product ad',
    available: true,
  },
  {
    slug: 'ad-02-luxury-promo',
    group: 'ugc-cgi',
    // TODO: owner to confirm final title & category
    title: 'Luxury Timepiece Promo',
    category: 'CGI AD',
    orientation: 'portrait',
    mp4: assetUrl('/videos/ads/ad-02-luxury-promo.mp4'),
    poster: assetUrl('/videos/ads/ad-02-luxury-promo.jpg'),
    alt: 'AI-generated luxury skeleton watch commercial in portrait format',
    available: true,
  },
  {
    slug: 'ad-03-luxury-cinematic',
    group: 'ugc-cgi',
    // TODO: owner to confirm final title & category
    title: 'Precision Gear Assembly',
    category: 'AI UGC',
    orientation: 'portrait',
    mp4: assetUrl('/videos/ads/ad-03-luxury-cinematic.mp4'),
    poster: assetUrl('/videos/ads/ad-03-luxury-cinematic.jpg'),
    alt: 'AI-generated exploded watch movement cinematic vertical ad',
    available: true,
  },
  {
    slug: 'ad-04-giant-billboard',
    group: 'ugc-cgi',
    // TODO: owner to confirm final title & category
    title: 'Athletic Footwear Launch',
    category: 'CGI AD',
    orientation: 'landscape',
    mp4: assetUrl('/videos/ads/ad-04-giant-billboard.mp4'),
    poster: assetUrl('/videos/ads/ad-04-giant-billboard.jpg'),
    alt: 'AI-generated CGI macro sneaker commercial in landscape format',
    available: true,
  },
  {
    slug: 'ad-05-neon-city',
    group: 'ugc-cgi',
    // TODO: owner to confirm final title & category
    title: 'Neon City Tech Spot',
    category: 'AI UGC',
    orientation: 'landscape',
    mp4: assetUrl('/videos/ads/ad-05-neon-city.mp4'),
    poster: assetUrl('/videos/ads/ad-05-neon-city.jpg'),
    alt: 'AI-generated neon cyberpunk city smartphone ad in landscape format',
    available: true,
  },

  // Group 2: AI Agents & Automation
  {
    slug: 'auto-01-whatsapp-agent',
    group: 'automation',
    // TODO: owner to confirm final title
    title: 'WhatsApp AI Agent: Appointment Booking',
    category: 'AI AGENT',
    orientation: 'landscape',
    mp4: assetUrl('/videos/automation/auto-01-whatsapp-agent.mp4'),
    poster: assetUrl('/videos/automation/auto-01-whatsapp-agent.jpg'),
    alt: 'AI-generated WhatsApp AI agent appointment booking workflow preview',
    available: true,
  },
  {
    slug: 'auto-04-calling-agent',
    group: 'automation',
    // TODO: owner to confirm final title
    title: 'AI Calling Agent Workflow',
    category: 'AI AGENT',
    orientation: 'landscape',
    mp4: assetUrl('/videos/automation/auto-04-calling-agent.mp4'),
    poster: assetUrl('/videos/automation/auto-04-calling-agent.jpg'),
    alt: 'AI-generated AI voice calling and CRM follow-up workflow preview',
    available: true,
  },
  {
    slug: 'auto-02-automation-engine',
    group: 'automation',
    // TODO: owner to confirm final title
    title: 'AI Automation Engine',
    category: 'AUTOMATION',
    orientation: 'landscape',
    mp4: assetUrl('/videos/automation/auto-02-automation-engine.mp4'),
    poster: assetUrl('/videos/automation/auto-02-automation-engine.jpg'),
    alt: 'AI-generated automated email and messaging pipeline preview',
    available: true,
  },
  {
    slug: 'auto-03-workflow-cards',
    group: 'automation',
    // TODO: owner to confirm final title
    title: 'AI Workflow: Form to CRM to Calendar',
    category: 'AUTOMATION',
    orientation: 'landscape',
    mp4: assetUrl('/videos/automation/auto-03-workflow-cards.mp4'),
    poster: assetUrl('/videos/automation/auto-03-workflow-cards.jpg'),
    alt: 'AI-generated core workflow engine visual preview',
    available: true,
  },
];
