import { forwardRef, useState } from 'react';
import PropTypes from 'prop-types';
import Field from './Field';
import Icon from './Icon';

/** Password input with a show/hide toggle. */
const PasswordField = forwardRef(function PasswordField({ label = 'Password', ...rest }, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Field ref={ref} label={label} type={show ? 'text' : 'password'} inputClassName="pr-[48px]" {...rest} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-xs top-[30px] w-10 h-10 inline-flex items-center justify-center rounded-md text-logo-slate hover:text-on-surface">
        <Icon name={show ? 'visibility_off' : 'visibility'} className="text-title-md" />
      </button>
    </div>
  );
});

PasswordField.propTypes = { label: PropTypes.node };
export default PasswordField;
