import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Pill buttons for a product option such as Finish or Colour. */
export default function VariantPicker({ variant, value, onChange }) {
  return (
    <fieldset>
      <legend className="font-navigation text-navigation text-on-surface mb-sm">
        {variant.name}: <span className="text-logo-slate font-body">{value}</span>
      </legend>
      <div className="flex flex-wrap gap-sm">
        {variant.options.map((opt) => {
          const active = opt === value;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt)}
              className={cx('press rounded-full px-lg py-xs font-body text-body-sm border transition-colors duration-state-change', active ? 'border-primary bg-muted text-primary' : 'border-border text-on-surface hover:border-primary')}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

VariantPicker.propTypes = {
  variant: PropTypes.shape({ name: PropTypes.string.isRequired, options: PropTypes.arrayOf(PropTypes.string).isRequired }).isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};
