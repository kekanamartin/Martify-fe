import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/**
 * Material Symbols Outlined icon (the icon set used by the Stitch designs).
 * Decorative by default; pass `label` to make it announce.
 */
export default function Icon({ name, filled = false, className, label }) {
  return (
    <span
      className={cx('material-symbols-outlined', filled && 'icon-filled', className)}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      {name}
    </span>
  );
}

Icon.propTypes = {
  name: PropTypes.string.isRequired,
  filled: PropTypes.bool,
  className: PropTypes.string,
  label: PropTypes.string,
};
