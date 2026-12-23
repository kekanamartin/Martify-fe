import { forwardRef } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import Spinner from './Spinner';
import { cx } from '../../utils/format';

/** Class recipes copied from the Stitch "Button" component sheet. */
const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-secondary shadow-soft',
  secondary: 'bg-surface text-secondary border border-secondary hover:bg-muted',
  inverse: 'bg-surface text-primary hover:bg-muted',
  ghost: 'bg-transparent text-on-surface hover:bg-muted',
  danger: 'bg-error text-on-error hover:bg-secondary',
  promo: 'bg-tertiary text-on-tertiary hover:bg-secondary',
  // Warm yellow button for deals and banners (dark text: 11:1 contrast).
  warm: 'bg-deal text-deal-ink hover:bg-acc-yellow',
  // Outline button for use on coloured banners.
  'ghost-light': 'bg-on-primary/10 text-on-primary border border-on-primary/60 hover:bg-on-primary/20',
  link: 'bg-transparent text-primary underline decoration-dotted underline-offset-4 hover:text-secondary !px-0 !py-0',
};

const SIZES = {
  sm: 'px-lg py-xs font-body text-body-sm gap-xs',
  md: 'px-xl py-sm font-body text-body-medium gap-sm',
  lg: 'px-2xl py-md font-body text-body-medium gap-sm',
};

/**
 * Martify button. Renders a <Link> when `to` is given, an <a> for `href`, else a <button>.
 *
 * @example <Button icon="shopping_bag" onClick={add}>Add to cart</Button>
 * @example <Button to="/checkout" variant="primary" block>Proceed to checkout</Button>
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', icon, iconRight, loading = false, block = false, to, href, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  const classes = cx(
    'press inline-flex items-center justify-center rounded-xl select-none',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    SIZES[size],
    disabled || loading ? 'bg-muted text-logo-slate border-transparent cursor-not-allowed opacity-70' : VARIANTS[variant],
    block && 'w-full',
    className,
  );
  const content = (
    <>
      {loading ? <Spinner className="w-4 h-4" /> : icon && <Icon name={icon} className="text-title-md" />}
      {children && <span>{children}</span>}
      {iconRight && !loading && <Icon name={iconRight} className="text-title-md" />}
    </>
  );

  if (to && !disabled) {
    return <Link ref={ref} to={to} className={classes} {...rest}>{content}</Link>;
  }
  if (href && !disabled) {
    return <a ref={ref} href={href} className={classes} {...rest}>{content}</a>;
  }
  return (
    <button ref={ref} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

Button.propTypes = {
  variant: PropTypes.oneOf(Object.keys(VARIANTS)),
  size: PropTypes.oneOf(Object.keys(SIZES)),
  icon: PropTypes.string,
  iconRight: PropTypes.string,
  loading: PropTypes.bool,
  block: PropTypes.bool,
  to: PropTypes.string,
  href: PropTypes.string,
  className: PropTypes.string,
  children: PropTypes.node,
  disabled: PropTypes.bool,
  type: PropTypes.oneOf(['button', 'submit', 'reset']),
};

export default Button;
