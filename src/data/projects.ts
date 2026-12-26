import { assetUrl } from '../utils/assetPath';

export interface ProjectVideoSources {
  mp4: string;
  webm: string;
}

export interface ProjectItem {
  slug: string;
  number: string;
  category: 'Web' | 'Concept' | 'AI' | 'Creative';
  name: string;
  url: string;
  description: string;
  video: ProjectVideoSources;
  poster: string;
}

// TODO: owner can change names, categories and add more projects later,
// for example AI automation or AI UGC/CGI work, just by adding objects to this array.
// TODO: if some of these are concept/demo sites and not paid client work,
// set category to "Concept" so the portfolio stays honest.
export const PROJECTS: ProjectItem[] = [
  {
    slug: 'ganga-motor',
    number: '01',
    category: 'Web',
    name: 'Ganga Motor Driving School',
    url: 'https://sitovra.com/',
    description:
      'Driving school website for Gurugram: dual-control cars, doorstep pickup, licence support.',
    video: {
      mp4: assetUrl('/videos/ganga-motor.mp4'),
      webm: assetUrl('/videos/ganga-motor.webm'),
    },
    poster: assetUrl('/videos/ganga-motor.jpg'),
  },
  {
    slug: 'lunelle-salon',
    number: '02',
    category: 'Web',
    name: 'Lunelle Luxury Salon',
    url: 'https://lunelle-luxury-salon.netlify.app/',
    description:
      'Luxury salon and beauty atelier site with before/after slider and online appointment booking.',
    video: {
      mp4: assetUrl('/videos/lunelle-salon.mp4'),
      webm: assetUrl('/videos/lunelle-salon.webm'),
    },
    poster: assetUrl('/videos/lunelle-salon.jpg'),
  },
  {
    slug: 'aura-royale',
    number: '03',
    category: 'Web',
    name: 'Aura Royale Fine Dining',
    url: 'https://royalrestaurent7.netlify.app/',
    description:
      'Fine-dining restaurant site with table booking and online ordering.',
    video: {
      mp4: assetUrl('/videos/aura-royale.mp4'),
      webm: assetUrl('/videos/aura-royale.webm'),
    },
    poster: assetUrl('/videos/aura-royale.jpg'),
  },
];
