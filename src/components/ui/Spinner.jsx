import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Small circular loading indicator that inherits the text colour. */
export default function Spinner({ className, label = 'Loading' }) {
  return (
    <span role="status" aria-label={label} className={cx('inline-block w-5 h-5 rounded-full border-2 border-current border-r-transparent animate-spin-smooth', className)} />
  );
}

Spinner.propTypes = { className: PropTypes.string, label: PropTypes.string };
