import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { cx } from '../../utils/format';

/** Martify wordmark (from assets/brand). On dark surfaces it sits on a white chip, as in the designs. */
export default function Logo({ to = '/', onDark = false, className }) {
  return (
    <Link to={to} aria-label="Martify home" className={cx('inline-flex items-center shrink-0 rounded-sm', onDark && 'bg-surface px-sm py-xs', className)}>
      <img src="/images/martify-logo.jpg" alt="Martify Online Store" width="120" height="40" className={cx('w-auto object-contain', onDark ? 'h-8' : 'h-9 sm:h-10')} />
    </Link>
  );
}

Logo.propTypes = { to: PropTypes.string, onDark: PropTypes.bool, className: PropTypes.string };
