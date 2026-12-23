/**
 * Placeholder content for the colourful home page. Everything the home page mosaic shows comes from this file
 * (or from the banners set in Admin → Website Settings), so banners, texts and links are replaced here without touching
 * any component. No artwork: gradients, an icon and text only.
 *
 * Accent names match the palette in src/styles/index.css and DESIGN.md:
 * orange, pink, purple, teal, yellow, green, sky, rose.
 */

/** The large banner. A banner saved in Website Settings (title, subtitle, button, image) overrides these texts. */
export const HERO_MAIN = {
  eyebrow: 'Festive edit · Up to 35% off',
  title: 'Shop Smart. Live More.',
  text: 'Everyday goods from verified South African vendors, delivered home or ready at your nearest Retail Point.',
  cta: { label: 'Shop now', to: '/shop' },
  secondary: { label: "Today's Deals", to: '/deals/today' },
};

/** Three or four small coloured cards beside the banner. Change the text, link, accent or icon freely. */
export const HERO_CARDS = [
  { id: 'home', title: 'Home and Kitchen', text: 'Fresh looks for every room', to: '/category/home-and-kitchen', accent: 'orange', icon: 'chair' },
  { id: 'tech', title: 'Electronics', text: 'Headphones, speakers, desk tech', to: '/category/electronics', accent: 'pink', icon: 'headphones' },
  { id: 'rp', title: 'Retail Points', text: 'Collect near you, no delivery wait', to: '/retail-points', accent: 'teal', icon: 'storefront' },
  { id: 'new', title: 'New arrivals', text: 'Just landed from our vendors', to: '/new-arrivals', accent: 'purple', icon: 'new_releases' },
];

/** Accent order for the category tiles (repeats if there are more categories than colours). */
export const TILE_ACCENTS = ['orange', 'pink', 'purple', 'teal', 'yellow', 'green', 'sky', 'rose'];

/** Optional fixed colour for a category id, e.g. { electronics: 'sky' }. Others follow TILE_ACCENTS in order. */
export const CATEGORY_ACCENT_OVERRIDES = {};

/** Static class names for each accent (Tailwind must see them written out in full). */
export const ACCENT_CLASS = {
  orange: 'mf-accent-orange',
  pink: 'mf-accent-pink',
  purple: 'mf-accent-purple',
  teal: 'mf-accent-teal',
  yellow: 'mf-accent-yellow',
  green: 'mf-accent-green',
  sky: 'mf-accent-sky',
  rose: 'mf-accent-rose',
};

/** Gradient classes for the small hero cards, by accent. */
export const CARD_GRADIENT = {
  orange: 'bg-grad-promo-1',
  pink: 'bg-grad-promo-2',
  teal: 'bg-grad-promo-3',
  purple: 'bg-grad-promo-4',
  yellow: 'bg-acc-yellow',
  green: 'bg-acc-green',
  sky: 'bg-acc-sky',
  rose: 'bg-acc-rose',
};

export const accentFor = (categoryId, index) => CATEGORY_ACCENT_OVERRIDES[categoryId] ?? TILE_ACCENTS[index % TILE_ACCENTS.length];

/** Deals block texts. */
export const DEALS = {
  title: 'Deals of the day',
  text: 'Fresh prices every day. When the timer ends, so do the deals.',
  cta: { label: 'See all deals', to: '/deals/today' },
};

/** End of today in South Africa (UTC+2, no daylight saving), used for the countdown when no deal has its own end time. */
export function endOfTodayISO(now = new Date()) {
  const sa = new Date(now.getTime() + 2 * 3_600_000);
  const end = Date.UTC(sa.getUTCFullYear(), sa.getUTCMonth(), sa.getUTCDate() + 1) - 2 * 3_600_000;
  return new Date(end).toISOString();
}

/* ------------------------------------------------------------------------------------------------
 * HOME PAGE BANNER SLIDER  (PLACEHOLDER CONTENT: replace the texts, links, images and colours below)
 * Everything the slider and the three promo cards under it show comes from HERO_SLIDES and PROMO_BANNERS.
 * Nothing here is final artwork or a final offer.
 *
 * Slide fields:
 *   label   small tag above the headline (e.g. "Mega Sale")
 *   title   large headline          text   one short line
 *   cta     { label, to }  button, link to an existing page (/shop, /deals/today, /new-arrivals, /retail-points ...)
 *   badge   optional round sticker on the visual side (e.g. "Up to 35% off")
 *   image   optional photo from /public/images (no external images). Without it, the icon below is shown on a coloured shape.
 *   icon    Material Symbols name used when there is no image
 *   bg      gradient class (bg-grad-hero, bg-grad-deal, bg-grad-promo-1..4, bg-grad-brand)
 *   tone    'dark'  = white text (use on bg-grad-hero / bg-grad-brand), 'light' = dark text (use on the yellow, orange, pink, teal, purple gradients)
 *   accent  accent name for the label chip and sticker (orange, pink, purple, teal, yellow, green, sky, rose)
 * A banner saved in Admin > Website Settings still overrides the texts and link of slide 1.
 * ---------------------------------------------------------------------------------------------- */
export const SLIDER_SETTINGS = {
  intervalMs: 6000, // time between slides; autoplay is also off when the visitor prefers reduced motion
  ariaLabel: 'Featured offers',
};

export const HERO_SLIDES = [
  {
    id: 'mega-sale',
    label: 'Mega Sale',
    title: 'Electronics sale, up to 35% off',
    text: 'Headphones, speakers and desk tech from verified vendors.',
    cta: { label: 'Shop the sale', to: '/shop' },
    badge: 'Up to 35% off',
    image: '/images/deal_headphones.jpg',
    icon: 'headphones',
    bg: 'bg-grad-hero',
    tone: 'dark',
    accent: 'yellow',
  },
  {
    id: 'one-day',
    label: 'One Day Only',
    title: 'Fresh deals every day',
    text: 'New prices each morning. When the timer ends, so do the deals.',
    cta: { label: "See today's deals", to: '/deals/today' },
    badge: 'Ends tonight',
    image: '/images/deal_ceramic_set.jpg',
    icon: 'bolt',
    bg: 'bg-grad-deal',
    tone: 'light',
    accent: 'orange',
  },
  {
    id: 'new-arrivals',
    label: 'New arrivals',
    title: 'Just landed from our vendors',
    text: 'Be the first to shop the newest home and living picks.',
    cta: { label: 'See what is new', to: '/new-arrivals' },
    badge: 'New in',
    image: '/images/deal_linen_throw.jpg',
    icon: 'new_releases',
    bg: 'bg-grad-promo-4',
    tone: 'light',
    accent: 'purple',
  },
  {
    id: 'retail-points',
    label: 'Retail Points',
    title: 'Collect near you, no waiting',
    text: 'Pick up parcels up to 20 kg at a Martify Retail Point.',
    cta: { label: 'Find a Retail Point', to: '/retail-points' },
    badge: 'Free collection',
    icon: 'storefront',
    bg: 'bg-grad-promo-3',
    tone: 'light',
    accent: 'teal',
  },
];

/** Three promo cards under the slider (PLACEHOLDER). Same fields as HERO_CARDS: title, text, to, accent, icon. */
export const PROMO_BANNERS = [
  { id: 'home', title: 'Home and Kitchen', text: 'Fresh looks for every room', to: '/category/home-and-kitchen', accent: 'orange', icon: 'chair', tag: 'Up to 30% off' },
  { id: 'tech', title: 'Electronics', text: 'Headphones, speakers, desk tech', to: '/category/electronics', accent: 'pink', icon: 'headphones', tag: 'Hot picks' },
  { id: 'best', title: 'Best sellers', text: 'What South Africa is buying', to: '/best-sellers', accent: 'yellow', icon: 'workspace_premium', tag: 'Top 50' },
];
