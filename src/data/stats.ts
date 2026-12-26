export interface HeroStatItem {
  value: string;
  label: string;
}

export const STATS = {
  clientsCount: '20+',
  worksCount: '20+',
  experienceYears: '1',
  experienceLabel: 'Year Experience',
  ratingAverage: '4.9 / 5',
} as const;

export const HERO_STATS: HeroStatItem[] = [
  { value: STATS.clientsCount, label: 'Clients' },
  { value: STATS.worksCount, label: 'Works' },
  { value: STATS.experienceYears, label: STATS.experienceLabel },
];

export const ABOUT_STATS: string[] = [
  '3 Core Services',
  `${STATS.worksCount} Projects Delivered`,
  'India & USA Clients',
];

export const REVIEWS_STATS = {
  average: STATS.ratingAverage,
  label: `${STATS.ratingAverage} average rating from ${STATS.clientsCount} happy clients`,
} as const;
