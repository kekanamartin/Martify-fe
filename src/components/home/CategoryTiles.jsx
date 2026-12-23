import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Skeleton from '../ui/Skeleton';
import { ACCENT_CLASS, accentFor } from '../../data/homeTheme';
import { cx } from '../../utils/format';

/**
 * Row of coloured category shortcuts. Each category gets its own accent colour (see accentFor in data/homeTheme.js).
 * On phones the row scrolls sideways; from tablet width it wraps into a grid.
 */
export default function CategoryTiles({ categories, loading = false }) {
  return (
    <ul className="flex sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-md overflow-x-auto sm:overflow-visible scrollbar-none -mx-lg px-lg sm:mx-0 sm:px-0 snap-x pb-xs" aria-label="Shop by category">
      {loading
        ? Array.from({ length: 8 }, (_, i) => <li key={i} className="shrink-0 w-[104px] sm:w-auto"><Skeleton className="h-[112px] rounded-xl" /></li>)
        : categories.map((c, i) => (
            <li key={c.id} className={cx('shrink-0 w-[104px] sm:w-auto snap-start stagger-item', ACCENT_CLASS[accentFor(c.id, i)])} style={{ '--i': i }}>
              <Link
                to={`/category/${c.id}`}
                className="group flex h-full flex-col items-center justify-center gap-sm rounded-xl bg-acc-soft px-sm py-md text-center shadow-soft transition-[transform,box-shadow] duration-state-change hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-acc text-secondary transition-transform duration-surface-enter group-hover:scale-110">
                  <Icon name={c.icon ?? 'category'} className="text-section-display" />
                </span>
                <span className="font-navigation text-navigation text-secondary leading-tight line-clamp-2">{c.name}</span>
                {typeof c.productCount === 'number' && <span className="font-label text-label text-logo-slate">{c.productCount} {c.productCount === 1 ? 'item' : 'items'}</span>}
              </Link>
            </li>
          ))}
    </ul>
  );
}

CategoryTiles.propTypes = { categories: PropTypes.arrayOf(PropTypes.object).isRequired, loading: PropTypes.bool };
