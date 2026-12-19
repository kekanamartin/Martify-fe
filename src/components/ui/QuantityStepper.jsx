import PropTypes from 'prop-types';
import Icon from './Icon';
import { cx } from '../../utils/format';

/** − qty + control with 44px touch targets on phones. */
export default function QuantityStepper({ value, min = 1, max = 99, onChange, label = 'Quantity', size = 'md', className }) {
  const btn = cx('inline-flex items-center justify-center text-on-surface hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-colors duration-state-change', size === 'sm' ? 'w-8 h-8' : 'w-10 h-10');
  return (
    <div role="group" aria-label={label} className={cx('inline-flex items-center rounded-full border border-border bg-surface', className)}>
      <button type="button" className={cx(btn, 'rounded-l-full')} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <Icon name="remove" className="text-body" />
      </button>
      <span className={cx('text-center font-body tabular-nums', size === 'sm' ? 'w-7 text-body-sm' : 'w-9 text-body')} aria-live="polite">{value}</span>
      <button type="button" className={cx(btn, 'rounded-r-full')} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Icon name="add" className="text-body" />
      </button>
    </div>
  );
}

QuantityStepper.propTypes = {
  value: PropTypes.number.isRequired,
  min: PropTypes.number,
  max: PropTypes.number,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'md']),
  className: PropTypes.string,
};
