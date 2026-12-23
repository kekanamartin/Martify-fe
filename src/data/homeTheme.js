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
