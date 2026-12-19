import { forwardRef, useId } from 'react';
import PropTypes from 'prop-types';
import Icon from './Icon';
import { cx } from '../../utils/format';

/**
 * Labelled form field. Renders an <input>, <textarea> (as="textarea") or <select> (as="select").
 * Errors use the functional error colour and are linked with aria-describedby.
 */
const Field = forwardRef(function Field({ label, hint, error, as = 'input', icon, className, inputClassName, children, required, ...rest }, ref) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const Tag = as;
  const base = cx(
    'w-full rounded-xl border bg-surface font-body text-body text-on-surface placeholder:text-logo-slate transition-colors duration-state-change focus:ring-0',
    error ? 'border-error focus:border-error' : 'border-border focus:border-primary',
    icon ? 'pl-[44px] pr-lg py-sm' : 'px-lg py-sm',
    as === 'textarea' && 'min-h-[120px]',
    inputClassName,
  );
  return (
    <div className={cx('flex flex-col gap-xs', className)}>
      {label && (
        <label htmlFor={id} className="font-navigation text-navigation text-on-surface">
          {label}
          {required && <span className="text-error" aria-hidden="true"> *</span>}
        </label>
      )}
      <div className="relative">
        {icon && <Icon name={icon} className="absolute left-lg top-1/2 -translate-y-1/2 text-title-md text-logo-slate pointer-events-none" />}
        <Tag ref={ref} id={id} className={base} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} required={required} {...rest}>
          {children}
        </Tag>
      </div>
      {hint && !error && <p id={`${id}-hint`} className="font-label text-label text-logo-slate">{hint}</p>}
      {error && (
        <p id={`${id}-err`} className="font-label text-label text-error inline-flex items-center gap-xs">
          <Icon name="error" className="text-body-sm" />
          {error}
        </p>
      )}
    </div>
  );
});

Field.propTypes = {
  label: PropTypes.node,
  hint: PropTypes.node,
  error: PropTypes.string,
  as: PropTypes.oneOf(['input', 'textarea', 'select']),
  icon: PropTypes.string,
  className: PropTypes.string,
  inputClassName: PropTypes.string,
  children: PropTypes.node,
  required: PropTypes.bool,
};

export default Field;
