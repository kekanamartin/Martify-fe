import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import { ACCENT_CLASS, CARD_GRADIENT } from '../../data/homeTheme';
import { cx } from '../../utils/format';

/**
 * Home page hero: one large banner and a few small coloured promo cards (mosaic).
 * Data-driven: pass `main` and `cards` (see src/data/homeTheme.js). A banner `image` is optional; without it
 * the banner is a gradient with decorative shapes, so placeholder content needs no artwork.
 */
export default function HeroMosaic({ main, cards }) {
  return (
    <section aria-label="Featured" className="max-w-7xl mx-auto px-lg sm:px-xl pt-lg sm:pt-xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-md sm:gap-lg">
        {/* Large banner */}
        <div className="relative col-span-2 lg:row-span-2 overflow-hidden rounded-xl bg-grad-hero text-on-primary shadow-card animate-rise-in min-h-[280px] sm:min-h-[340px] lg:min-h-[420px]">
          <span aria-hidden="true" className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-acc-pink/40 blur-2xl" />
          <span aria-hidden="true" className="absolute -right-8 bottom-4 w-48 h-48 rounded-full bg-acc-orange/30 blur-2xl" />
          <span aria-hidden="true" className="absolute right-24 -bottom-16 w-56 h-56 rounded-full bg-acc-teal/25 blur-2xl" />
          {main.image && <img src={main.image} alt="" width="800" height="600" fetchPriority="high" className="absolute inset-y-0 right-0 h-full w-full sm:w-[45%] object-cover opacity-30 sm:opacity-95 [mask-image:linear-gradient(to_right,transparent,black_55%)]" />}
          <div className="relative flex h-full flex-col justify-center gap-md p-xl sm:p-2xl lg:p-3xl sm:max-w-[58%] lg:max-w-[32rem]">
            {main.eyebrow && <span className="self-start rounded-full bg-deal px-md py-xs font-label text-label text-deal-ink">{main.eyebrow}</span>}
            <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-primary text-balance">{main.title}</h1>
            {main.text && <p className="font-body text-body text-on-primary/95 text-pretty max-w-md">{main.text}</p>}
            <div className="flex flex-wrap items-center gap-md pt-sm">
              <Button variant="warm" size="lg" to={main.cta.to} iconRight="arrow_forward">{main.cta.label}</Button>
              {main.secondary && <Button variant="ghost-light" size="lg" to={main.secondary.to}>{main.secondary.label}</Button>}
            </div>
          </div>
        </div>

        {/* Small promo cards */}
        {cards.slice(0, 4).map((c, i) => (
          <Link
            key={c.id}
            to={c.to}
            className={cx(
              'group stagger-item relative flex min-h-[130px] sm:min-h-[150px] flex-col justify-between overflow-hidden rounded-xl p-lg text-secondary shadow-card transition-[transform,box-shadow] duration-state-change hover:-translate-y-0.5 hover:shadow-lift',
              ACCENT_CLASS[c.accent], CARD_GRADIENT[c.accent] ?? 'bg-acc',
            )}
            style={{ '--i': i }}
          >
            <Icon name={c.icon} className="absolute -right-2 -bottom-3 text-[96px] sm:text-[110px] text-secondary/15 transition-transform duration-surface-enter group-hover:scale-110" />
            <span className="relative">
              <span className="block font-title text-title-md leading-snug">{c.title}</span>
              <span className="block font-body text-body-sm mt-xs text-pretty max-w-[16ch] sm:max-w-[20ch]">{c.text}</span>
            </span>
            <span className="relative inline-flex items-center gap-xs font-navigation text-navigation underline decoration-secondary/40 underline-offset-4">
              Shop now <Icon name="arrow_forward" className="text-body transition-transform duration-state-change group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

HeroMosaic.propTypes = {
  main: PropTypes.shape({
    eyebrow: PropTypes.string,
    title: PropTypes.string.isRequired,
    text: PropTypes.string,
    image: PropTypes.string,
    cta: PropTypes.shape({ label: PropTypes.string, to: PropTypes.string }).isRequired,
    secondary: PropTypes.shape({ label: PropTypes.string, to: PropTypes.string }),
  }).isRequired,
  cards: PropTypes.arrayOf(PropTypes.object).isRequired,
};
