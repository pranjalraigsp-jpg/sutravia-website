import { assetUrl } from '../utils/assetPath';

export interface MarqueeTileItem {
  id: number;
  tag: 'WEBSITE' | 'AI AGENT' | 'CGI AD' | 'AUTOMATION';
  title: string;
  accent: string;
  image?: string;
  video?: string;
  poster?: string;
  alt: string;
}

const WEBSITE_POSTERS = [
  assetUrl('/videos/ganga-motor.jpg'),
  assetUrl('/videos/lunelle-salon.jpg'),
  assetUrl('/videos/aura-royale.jpg'),
];

const CGI_POSTERS = [
  assetUrl('/videos/ads/ad-01-particle-assembly.jpg'),
  assetUrl('/videos/ads/ad-02-luxury-promo.jpg'),
  assetUrl('/videos/ads/ad-03-luxury-cinematic.jpg'),
  assetUrl('/videos/ads/ad-04-giant-billboard.jpg'),
  assetUrl('/videos/ads/ad-05-neon-city.jpg'),
];

const AUTO_POSTERS = [
  assetUrl('/videos/automation/auto-01-whatsapp-agent.jpg'),
  assetUrl('/videos/automation/auto-02-automation-engine.jpg'),
  assetUrl('/videos/automation/auto-03-workflow-cards.jpg'),
  assetUrl('/videos/automation/auto-04-calling-agent.jpg'),
];

export const MARQUEE_TILES: MarqueeTileItem[] = [
  {
    id: 1,
    tag: 'WEBSITE',
    title: 'Ganga Motor Driving School',
    accent: 'from-[#B600A8]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[0],
    alt: 'Sutravia website showcase for Ganga Motor Driving School',
  },
  {
    id: 2,
    tag: 'AI AGENT',
    title: '24/7 WhatsApp Closer',
    accent: 'from-[#14998F]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[0],
    video: assetUrl('/videos/automation/auto-01-whatsapp-agent.mp4'),
    poster: AUTO_POSTERS[0],
    alt: 'Sutravia 24/7 WhatsApp AI agent showcase',
  },
  {
    id: 3,
    tag: 'CGI AD',
    title: 'Athletic Footwear Launch',
    accent: 'from-[#BE4C00]/35 via-[#B600A8]/20 to-[#0C0C0C]',
    image: CGI_POSTERS[3],
    video: assetUrl('/videos/ads/ad-04-giant-billboard.mp4'),
    poster: CGI_POSTERS[3],
    alt: 'Sutravia 3D CGI athletic footwear ad showcase',
  },
  {
    id: 4,
    tag: 'AUTOMATION',
    title: 'AI Automation Engine',
    accent: 'from-[#14998F]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[1],
    video: assetUrl('/videos/automation/auto-02-automation-engine.mp4'),
    poster: AUTO_POSTERS[1],
    alt: 'Sutravia CRM and email automation engine showcase',
  },
  {
    id: 5,
    tag: 'WEBSITE',
    title: 'Lunelle Luxury Salon',
    accent: 'from-[#7621B0]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[1],
    alt: 'Sutravia luxury salon website showcase',
  },
  {
    id: 6,
    tag: 'CGI AD',
    title: 'Luxury Timepiece Promo',
    accent: 'from-[#B600A8]/35 via-[#BE4C00]/20 to-[#0C0C0C]',
    image: CGI_POSTERS[1],
    alt: 'Sutravia luxury skeleton watch CGI reel showcase',
  },
  {
    id: 7,
    tag: 'AI AGENT',
    title: 'AI Calling Agent Workflow',
    accent: 'from-[#14998F]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[3],
    alt: 'Sutravia AI voice calling agent showcase',
  },
  {
    id: 8,
    tag: 'AUTOMATION',
    title: 'Form to CRM to Calendar',
    accent: 'from-[#7621B0]/35 via-[#14998F]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[2],
    alt: 'Sutravia automated workflow cards showcase',
  },
  {
    id: 9,
    tag: 'WEBSITE',
    title: 'Aura Royale Fine Dining',
    accent: 'from-[#B600A8]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[2],
    alt: 'Sutravia fine dining restaurant website showcase',
  },
  {
    id: 10,
    tag: 'CGI AD',
    title: 'Precision Gear Assembly',
    accent: 'from-[#BE4C00]/35 via-[#B600A8]/20 to-[#0C0C0C]',
    image: CGI_POSTERS[2],
    alt: 'Sutravia luxury mechanical watch CGI commercial showcase',
  },
  {
    id: 11,
    tag: 'AI AGENT',
    title: 'WhatsApp Booking Agent',
    accent: 'from-[#14998F]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[0],
    alt: 'Sutravia WhatsApp appointment booking AI agent showcase',
  },
  {
    id: 12,
    tag: 'AUTOMATION',
    title: 'Instant Pipeline Sync',
    accent: 'from-[#14998F]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[1],
    alt: 'Sutravia automated lead pipeline sync showcase',
  },
  {
    id: 13,
    tag: 'WEBSITE',
    title: 'Conversion Web Studio',
    accent: 'from-[#B600A8]/35 via-[#BE4C00]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[0],
    alt: 'Sutravia conversion-focused web design showcase',
  },
  {
    id: 14,
    tag: 'CGI AD',
    title: 'Neon City Product Spot',
    accent: 'from-[#7621B0]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: CGI_POSTERS[4],
    video: assetUrl('/videos/ads/ad-05-neon-city.mp4'),
    poster: CGI_POSTERS[4],
    alt: 'Sutravia neon city CGI commercial showcase',
  },
  {
    id: 15,
    tag: 'AI AGENT',
    title: '24/7 Support Desk AI',
    accent: 'from-[#14998F]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[3],
    video: assetUrl('/videos/automation/auto-04-calling-agent.mp4'),
    poster: AUTO_POSTERS[3],
    alt: 'Sutravia 24/7 customer support AI agent showcase',
  },
  {
    id: 16,
    tag: 'AUTOMATION',
    title: 'Core Workflow Engine',
    accent: 'from-[#14998F]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[2],
    video: assetUrl('/videos/automation/auto-03-workflow-cards.mp4'),
    poster: AUTO_POSTERS[2],
    alt: 'Sutravia automated business workflow showcase',
  },
  {
    id: 17,
    tag: 'WEBSITE',
    title: 'Beauty Atelier Portal',
    accent: 'from-[#B600A8]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[1],
    alt: 'Sutravia beauty atelier website showcase',
  },
  {
    id: 18,
    tag: 'CGI AD',
    title: 'Golden Particle Reveal',
    accent: 'from-[#BE4C00]/35 via-[#B600A8]/20 to-[#0C0C0C]',
    image: CGI_POSTERS[0],
    alt: 'Sutravia golden particle CGI reveal showcase',
  },
  {
    id: 19,
    tag: 'AI AGENT',
    title: 'Real Estate Lead Concierge',
    accent: 'from-[#14998F]/35 via-[#1D4ED8]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[3],
    alt: 'Sutravia real estate AI lead concierge showcase',
  },
  {
    id: 20,
    tag: 'AUTOMATION',
    title: 'Email & CRM Follow-Ups',
    accent: 'from-[#7621B0]/35 via-[#14998F]/20 to-[#0C0C0C]',
    image: AUTO_POSTERS[1],
    alt: 'Sutravia automated email and CRM follow-up showcase',
  },
  {
    id: 21,
    tag: 'WEBSITE',
    title: 'Fine Dining Reservations',
    accent: 'from-[#B600A8]/35 via-[#7621B0]/20 to-[#0C0C0C]',
    image: WEBSITE_POSTERS[2],
    alt: 'Sutravia restaurant reservation website showcase',
  },
];
