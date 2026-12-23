import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import { ACCENT_CLASS, CARD_GRADIENT } from '../../data/homeTheme';
import { cx } from '../../utils/format';

/** Row of three small colourful promo cards under the slider. Data: PROMO_BANNERS in src/data/homeTheme.js. */
export default function PromoRow({ items }) {
  return (
    <section aria-label="Promotions" className="grid grid-cols-1 sm:grid-cols-3 gap-md sm:gap-lg">
      {items.slice(0, 3).map((c, i) => (
        <Link
          key={c.id}
          to={c.to}
          className={cx(
            'group stagger-item relative flex min-h-[120px] items-end justify-between overflow-hidden rounded-xl p-lg text-secondary shadow-card transition-[transform,box-shadow] duration-state-change hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            ACCENT_CLASS[c.accent], CARD_GRADIENT[c.accent] ?? 'bg-acc',
          )}
          style={{ '--i': i }}
        >
          <Icon name={c.icon} className="absolute -right-2 -top-2 text-[104px] text-secondary/15 transition-transform duration-surface-enter group-hover:scale-110" />
          <span className="relative">
            {c.tag && <span className="mb-xs inline-block rounded-full bg-white px-md py-xs font-label text-label text-secondary">{c.tag}</span>}
            <span className="block font-title text-title-md leading-snug">{c.title}</span>
            <span className="block font-body text-body-sm mt-xs text-pretty">{c.text}</span>
          </span>
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-on-secondary" aria-hidden="true">
            <Icon name="arrow_forward" className="text-body transition-transform duration-state-change group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </section>
  );
}

PromoRow.propTypes = { items: PropTypes.arrayOf(PropTypes.object).isRequired };
