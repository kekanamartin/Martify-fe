import { useId } from 'react';
import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Checkbox or radio with a label and an optional count/description on the right. */
export default function Checkbox({ label, description, meta, type = 'checkbox', className, ...rest }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cx('flex items-start gap-md cursor-pointer rounded-md py-xs', className)}>
      <input
        id={id}
        type={type}
        className={cx('mt-[3px] w-[18px] h-[18px] border-border text-primary focus:ring-primary focus:ring-offset-0', type === 'radio' ? 'rounded-full' : 'rounded-sm')}
        {...rest}
      />
      <span className="flex-1 min-w-0">
        <span className="block font-body text-body-sm text-on-surface">{label}</span>
        {description && <span className="block font-label text-label text-logo-slate mt-[2px]">{description}</span>}
      </span>
      {meta != null && <span className="font-label text-label text-logo-slate tabular-nums">{meta}</span>}
    </label>
  );
}

Checkbox.propTypes = {
  label: PropTypes.node.isRequired,
  description: PropTypes.node,
  meta: PropTypes.node,
  type: PropTypes.oneOf(['checkbox', 'radio']),
  className: PropTypes.string,
};
