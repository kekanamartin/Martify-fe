import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

const TONES = {
  promo: 'bg-tertiary text-on-tertiary',
  muted: 'bg-muted text-on-muted',
  primary: 'bg-primary text-on-primary',
  info: 'bg-muted text-primary',
  outline: 'bg-surface text-secondary border border-border',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-error',
  inverse: 'bg-surface text-primary',
  // Accent tones (colourful theme): deep fill with white text, or soft tint with dark text.
  new: 'bg-acc-teal-deep text-on-primary',
  best: 'bg-acc-purple-deep text-on-primary',
  deal: 'bg-deal text-deal-ink',
  warning: 'bg-warning-soft text-warning',
  orange: 'bg-acc-orange-soft text-acc-orange-deep',
  pink: 'bg-acc-pink-soft text-acc-pink-deep',
  purple: 'bg-acc-purple-soft text-acc-purple-deep',
  teal: 'bg-acc-teal-soft text-acc-teal-deep',
  sky: 'bg-acc-sky-soft text-acc-sky-deep',
  green: 'bg-acc-green-soft text-acc-green-deep',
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
