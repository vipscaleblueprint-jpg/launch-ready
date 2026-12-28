/*
 * What search engines and AI assistants are told about the site and its
 * pictures. One place: the components take their `alt` text from here, and the
 * build (seo/plugin.js) turns it into the page's meta tags, structured data,
 * plain-HTML copy, llms.txt, sitemap, picture file names and the description
 * stored inside each picture file.
 *
 * Only say what the site itself says. No asset imports here: Node reads it too.
 */

export const SITE = {
  // The live address: canonical and share links and the sitemap are built from it
  url: 'https://launch-ready.jenesiared.com',
  name: 'Jenesia Red',
  alternateName: 'Jen',
  title: 'Launch Ready! — Jenesia Red | Funnel Builder & AI Creatives Designer',
  description:
    'Jenesia Red is a funnel builder and AI creatives designer offering done-for-you funnels and sales pages for courses, programs, and services.',
  about:
    'Creative partner for coaches, course creators, and digital entrepreneurs who have something valuable to share and want help bringing it together and getting it out into the world.',
  roles: ['Funnel Builder', 'AI Creatives Designer'],
  from: 'Iloilo City, Philippines',
  services: [
    'Launch and funnel building',
    'Sales page design and development',
    'Social media management',
    'Creative and video production',
    'White-label agency support',
  ],
  themeColor: '#d72638',
  // Social-preview picture, 1200 × 630, in public/
  shareImage: {
    path: '/og-image.jpg',
    alt: 'Jenesia Red in a red velvet suit, seated in a chair against a red backdrop',
  },
}

// `file` is where the picture lives; `name` is what it's called once built.
export const IMAGES = {
  hero: {
    file: 'public/hero-portrait.webp',
    alt: 'Jenesia Red, funnel builder and AI creatives designer, crouching in a black sleeveless top and black knee-high boots',
  },
  heroShades: {
    file: 'public/hero-portrait-hover.webp',
    alt: 'Jenesia Red in red cat-eye sunglasses, a black sleeveless top and black knee-high boots',
  },
  seated: {
    file: 'src/assets/picsection 2.webp',
    name: 'jenesia-red-black-blazer-burgundy-boots',
    alt: 'Jenesia Red seated on the floor in a black blazer and burgundy boots',
  },
  thoughtful: {
    file: 'src/assets/picsection3-full.webp',
    name: 'jenesia-red-burgundy-pinstripe-suit-portrait',
    alt: 'Portrait of Jenesia Red in a burgundy pinstripe suit, pink shirt and tie, with a hand at the chin',
  },
  wink: {
    file: 'src/assets/picsection3.5-full.webp',
    name: 'jenesia-red-smiling-burgundy-suit',
    alt: 'Jenesia Red smiling and winking in a burgundy pinstripe suit',
  },
  chair: {
    file: 'src/assets/picsection4-card.webp',
    name: 'jenesia-red-seated-burgundy-suit',
    alt: 'Jenesia Red in a burgundy pinstripe suit, seated on a wooden chair and looking at the camera',
  },
  telephone: {
    file: 'src/assets/picsection5.webp',
    name: 'jenesia-red-holding-red-telephone',
    alt: 'Jenesia Red in red sunglasses and a burgundy denim jacket, holding a red corded telephone',
  },
  creators: {
    file: 'src/assets/testimonials-proof.webp',
    name: 'jenesia-red-100-plus-creators-helped',
    alt: '100+ creators helped, shown beside three client portraits',
  },
  cardYoga: {
    file: 'src/assets/cards section 3.5/pic1.webp',
    name: 'jenesia-red-about-yoga-card',
    alt: 'Yoga card: a woman stretching, with the words “A little movement, a little me-time.”',
  },
  cardWhy: {
    file: 'src/assets/cards section 3.5/pic2.webp',
    name: 'jenesia-red-about-ausome-parent-card',
    alt: 'Ausome Parent card: a smiling woman in a red turtleneck, with the words “Mom first, dreamer always.”',
  },
  cardPets: {
    file: 'src/assets/cards section 3.5/pic3.webp',
    name: 'jenesia-red-about-lexy-and-katana-card',
    alt: 'Lexy & Katana card: a grey cat and a Shih Tzu in costumes, with the words “My furry little sidekicks.”',
  },
  cardCity: {
    file: 'src/assets/cards section 3.5/pic4.webp',
    name: 'jenesia-red-about-city-of-love-card',
    alt: 'City of Love card: an airliner, with the words “A local with a love for good food.”',
  },
  backYoga: {
    file: 'src/assets/cards section 3.5/back-yoga.webp',
    name: 'jenesia-red-yoga-photo-collage',
    alt: 'Photo collage about yoga: mats and yoga poses',
  },
  backWhy: {
    file: 'src/assets/cards section 3.5/back-inspiration-card.webp',
    name: 'jenesia-red-ausome-parent-photo-collage',
    alt: 'Family photo collage from the Ausome Parent card',
  },
  backPets: {
    file: 'src/assets/cards section 3.5/back-lexy-card.webp',
    name: 'jenesia-red-pets-lexy-katana-photo-collage',
    alt: 'Photo collage of Lexy the cat and Katana the Shih Tzu',
  },
  backCity: {
    file: 'src/assets/cards section 3.5/back-city-of-love-card.webp',
    name: 'iloilo-city-of-love-food-photo-collage',
    alt: 'Photo collage of Iloilo City sights and local food',
  },
}

export const ALT = Object.fromEntries(Object.entries(IMAGES).map(([key, image]) => [key, image.alt]))
