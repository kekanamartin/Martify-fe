import PropTypes from 'prop-types';
import Icon from './Icon';
import { cx } from '../../utils/format';

/** Compact star rating "★ 4.9 (218)" as used on Stitch product cards. */
export default function Rating({ value, count, className, showStars = false }) {
  // No reviews, no rating: never show 0.0 for a product that nobody has reviewed.
  if (value == null || !(value > 0) || count === 0) return null;
  return (
    <span className={cx('inline-flex items-center gap-xs text-logo-slate', className)}>
      {showStars ? (
        <span className="inline-flex" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <Icon key={n} name="star" filled={value >= n - 0.25} className={cx('text-body-sm', value >= n - 0.25 ? 'text-primary' : 'text-border')} />
          ))}
        </span>
      ) : (
        <Icon name="star" filled className="text-body-sm text-primary" />
      )}
      <span className="font-body text-body-sm tabular-nums">
        <span className="sr-only">Rated </span>
        {value.toFixed(1)}
        {count != null && <> ({count}<span className="sr-only"> reviews</span>)</>}
      </span>
    </span>
  );
}

Rating.propTypes = {
  value: PropTypes.number.isRequired,
  count: PropTypes.number,
  className: PropTypes.string,
  showStars: PropTypes.bool,
};
