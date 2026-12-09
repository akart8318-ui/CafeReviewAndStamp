import type { GuestReview } from '../types';

export const CAFE_BRAND = {
  name: 'Globe Bakers & Café',
  shortName: 'GLOBE',
  location: 'BKT · Bakshi Ka Talab',
  established: 1969,
  tagline: 'BKT (Est. 1969)',
  googleReviewUrl:
    'https://search.google.com/local/writereview?placeid=ChIJP9m4dABRmTkRgl-26Xyw0fo',
  instagramUrl: 'https://www.instagram.com/globe__cafe_bkt/',
  instagramHandle: '@globe__cafe_bkt',
  logoSrc: '/images/logo.jpeg',
  counterImgSrc: '/images/counter.jpeg',
  interiorImgSrc: '/images/cafe-interior.jpeg',
} as const;

export const STAMP_CARD_SIZE = 5;

export interface StampMilestone {
  stampsRequired: number;
  title: string;
  reward: string;
  badge: string;
}

export const STAMP_MILESTONES: StampMilestone[] = [
  {
    stampsRequired: 5,
    title: 'Free Kulhad Tea or Special Café Offer',
    reward: 'Complimentary Kulhad Tea, Classic Bun Makkhan, or ₹50 Off Any Bakery Treat',
    badge: '5-Stamp Offer',
  },
];

export const REVIEW_QUICK_TAGS = [
  'Kulhad Tea & Coffee',
  'Fresh Hot Patties',
  'Classic Bun Makkhan',
  'Dry Fruit & Plum Cake',
  'Cold Coffee & Shakes',
  'Warm Ambience',
  'Quick Counter Service',
  'Heritage Taste Since 1969',
] as const;

export const CAFE_FAVORITES = [
  {
    category: 'Hot Sips & Chilled Brews',
    items: ['Kulhad Tea', 'Cold Coffee with Ice Cream', 'Hazelnut / Ice Black Coffee', 'Mint & Green Apple Mojito'],
  },
  {
    category: 'Oven-Fresh Bakery',
    items: ['Veg & Paneer Patties', 'Grill Bun Makkhan', 'Dry Fruit & Plum Slice Cake', 'Mawa & Besan Naan Khatai'],
  },
  {
    category: 'Café Bites & Shakes',
    items: ['Grilled Paneer Sandwich', 'KitKat & Chocolate Shake', 'Paneer Cheese Roll', 'Kaju Milk & Classic Lassi'],
  },
] as const;

export const SEEDED_HIGHLIGHTS: GuestReview[] = [
  {
    id: 'seed-1',
    author: 'Aarav Verma',
    rating: 5,
    tags: ['Kulhad Tea & Coffee', 'Fresh Hot Patties'],
    message:
      'Growing up around BKT, Globe Bakers has been our go-to evening spot. The hot paneer patties and kulhad chai never miss.',
    type: 'public-praise',
    createdAt: '2026-11-18T17:30:00.000Z',
    sentToGoogle: true,
  },
  {
    id: 'seed-2',
    author: 'Priya Singh',
    rating: 5,
    tags: ['Warm Ambience', 'Cold Coffee & Shakes'],
    message:
      'Love the revamped sage-green counter and warm lighting! Cold coffee with ice cream and dry fruit cake slice is our weekend ritual.',
    type: 'public-praise',
    createdAt: '2026-11-29T19:15:00.000Z',
    sentToGoogle: true,
  },
  {
    id: 'seed-3',
    author: 'Rohan Mishra',
    rating: 5,
    tags: ['Classic Bun Makkhan', 'Heritage Taste Since 1969'],
    message:
      'That Est. 1969 warmth shows in every bite. Crisp grill bun makkhan and friendly counter service every single time.',
    type: 'public-praise',
    createdAt: '2026-12-04T11:20:00.000Z',
    sentToGoogle: true,
  },
];
