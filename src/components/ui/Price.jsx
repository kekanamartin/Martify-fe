import PropTypes from 'prop-types';
import { cx, formatRand } from '../../utils/format';

/** Selling price with an optional struck-through compare-at price. */
export default function Price({ value, compareAt, size = 'md', className }) {
  const main = size === 'lg' ? 'font-display text-section-display' : 'font-title text-title-md';
  return (
    <span className={cx('inline-flex items-baseline gap-sm flex-wrap', className)}>
      <span className={cx(main, 'text-on-surface tabular-nums')}>{formatRand(value)}</span>
      {compareAt > value && (
        <span className="font-body text-body-sm text-logo-slate line-through tabular-nums">
          <span className="sr-only">Was </span>
          {formatRand(compareAt)}
        </span>
      )}
    </span>
  );
}

Price.propTypes = {
  value: PropTypes.number.isRequired,
  compareAt: PropTypes.number,
  size: PropTypes.oneOf(['md', 'lg']),
  className: PropTypes.string,
};
