import { forwardRef } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { cx } from '../../utils/format';

/** Round 40px icon button ("button-icon" in the Stitch sheet). `label` is required for screen readers. */
const IconButton = forwardRef(function IconButton({ icon, label, to, filled, className, iconClassName, children, ...rest }, ref) {
  const classes = cx(
    'press relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface hover:bg-muted',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    className,
  );
  const inner = (
    <>
      <Icon name={icon} filled={filled} className={cx('text-title-md', iconClassName)} />
      {children}
    </>
  );
  return to ? (
    <Link ref={ref} to={to} aria-label={label} className={classes} {...rest}>{inner}</Link>
  ) : (
    <button ref={ref} type="button" aria-label={label} className={classes} {...rest}>{inner}</button>
  );
});

IconButton.propTypes = {
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  to: PropTypes.string,
  filled: PropTypes.bool,
  className: PropTypes.string,
  iconClassName: PropTypes.string,
  children: PropTypes.node,
};

export default IconButton;
