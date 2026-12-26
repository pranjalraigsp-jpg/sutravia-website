import { REVIEWS_STATS } from './stats';

export interface ReviewItem {
  id: number;
  name: string;
  role: string;
  company: string;
  country: 'India' | 'USA';
  flag: string;
  rating: number;
  text: string;
}

export const REVIEWS_SUMMARY = REVIEWS_STATS;

// TODO: these are sample reviews; replace with real client reviews before going live.
export const REVIEWS: ReviewItem[] = [
  {
    id: 1,
    name: 'Rohan Mehta',
    role: 'Founder',
    company: 'UrbanKart',
    country: 'India',
    flag: '🇮🇳',
    rating: 5,
    text: 'Sutravia built our new website in record time. It looks premium, loads instantly and our enquiries went up within the first month.',
  },
  {
    id: 2,
    name: 'Priya Sharma',
    role: 'Marketing Head',
    company: 'GlowNest Beauty',
    country: 'India',
    flag: '🇮🇳',
    rating: 5,
    text: 'Their AI UGC ads feel completely real. Our cost per lead dropped and the creatives were ready in just a few days.',
  },
  {
    id: 3,
    name: 'Michael Carter',
    role: 'CEO',
    company: 'Brightline Solar',
    country: 'USA',
    flag: '🇺🇸',
    rating: 5,
    text: 'The AI agent they built now answers customer questions and books appointments 24/7. It saves my team at least 20 hours a week.',
  },
  {
    id: 4,
    name: 'Ananya Iyer',
    role: 'Co-Founder',
    company: 'LearnLoop Academy',
    country: 'India',
    flag: '🇮🇳',
    rating: 4.5,
    text: 'Smooth communication, clean design and on-time delivery. The automation they set up for our student onboarding is a game changer.',
  },
  {
    id: 5,
    name: 'Jessica Miller',
    role: 'Owner',
    company: 'Maple & Co. Candles',
    country: 'USA',
    flag: '🇺🇸',
    rating: 5,
    text: 'The CGI product ads look like a big-budget studio shoot. Our Instagram engagement doubled after we started using them.',
  },
  {
    id: 6,
    name: 'Arjun Nair',
    role: 'Director',
    company: 'Nair Realty Group',
    country: 'India',
    flag: '🇮🇳',
    rating: 5,
    text: 'Professional, creative and very reliable. Our WhatsApp lead automation works perfectly and no enquiry is missed anymore.',
  },
  {
    id: 7,
    name: 'David Thompson',
    role: 'Operations Manager',
    company: 'NorthPeak Logistics',
    country: 'USA',
    flag: '🇺🇸',
    rating: 4.5,
    text: 'They automated our reporting and customer follow-ups end to end. Great technical skill and very easy to work with.',
  },
  {
    id: 8,
    name: 'Sneha Kapoor',
    role: 'Founder',
    company: 'StyleSutra Boutique',
    country: 'India',
    flag: '🇮🇳',
    rating: 5,
    text: 'From the logo-based website to the AI reels, everything matched our brand perfectly. Highly recommended!',
  },
  {
    id: 9,
    name: 'Emily Johnson',
    role: 'Product Lead',
    company: 'Cloudwave SaaS',
    country: 'USA',
    flag: '🇺🇸',
    rating: 5,
    text: 'Fast, creative and detail-oriented. The landing page and AI demo video helped us close more demos in the first quarter.',
  },
];
