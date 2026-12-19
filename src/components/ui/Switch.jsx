import { useId } from 'react';
import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** On/off toggle (role="switch") with a label and optional description. */
export default function Switch({ checked, onChange, label, description, disabled = false }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-lg py-md">
      <label htmlFor={id} className={cx('min-w-0', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
        <span className="block font-body text-body-medium text-on-surface">{label}</span>
        {description && <span id={`${id}-d`} className="block font-body text-body-sm text-logo-slate">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx('relative shrink-0 w-11 h-6 rounded-full transition-colors duration-state-change disabled:cursor-not-allowed', checked ? 'bg-primary' : 'bg-border')}
      >
        <span className={cx('absolute top-[2px] left-[2px] w-5 h-5 rounded-full bg-surface shadow transition-transform duration-state-change', checked && 'translate-x-5')} />
      </button>
    </div>
  );
}

Switch.propTypes = { checked: PropTypes.bool.isRequired, onChange: PropTypes.func.isRequired, label: PropTypes.node.isRequired, description: PropTypes.node, disabled: PropTypes.bool };
