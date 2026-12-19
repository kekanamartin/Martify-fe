import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

const TONES = {
  promo: 'bg-tertiary text-on-tertiary',
  muted: 'bg-muted text-on-muted',
  primary: 'bg-primary text-on-primary',
  info: 'bg-muted text-primary',
  outline: 'bg-surface text-secondary border border-border',
  success: 'bg-[#E7F5EE] text-success',
  danger: 'bg-[#FDECEC] text-error',
  inverse: 'bg-surface text-primary',
};

/**
 * Pill badge ("badge-promo" / status in the Stitch sheet).
 * Use tone="promo" only for sales and discounts (DESIGN.md: never use error red for promos).
 */
export default function Badge({ tone = 'muted', size = 'md', className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-xs rounded-full font-label text-label whitespace-nowrap', size === 'sm' ? 'px-sm py-[2px]' : 'px-md py-xs', TONES[tone], className)}>
      {children}
    </span>
  );
}

Badge.propTypes = {
  tone: PropTypes.oneOf(Object.keys(TONES)),
  size: PropTypes.oneOf(['sm', 'md']),
  className: PropTypes.string,
  children: PropTypes.node,
};

/** Numeric count bubble ("badge-numeric"), e.g. on the cart icon. */
export function CountBadge({ count, className, pulseKey }) {
  if (!count) return null;
  return (
    <span key={pulseKey} aria-hidden="true" className={cx('absolute -top-xs -right-xs inline-flex items-center justify-center min-w-5 h-5 px-xs rounded-full bg-primary text-on-primary tabular-nums font-label text-label animate-pop', className)}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

CountBadge.propTypes = { count: PropTypes.number, className: PropTypes.string, pulseKey: PropTypes.number };
