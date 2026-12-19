import { useId, useRef } from 'react';
import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/**
 * Accessible tabs (arrow keys move between tabs). Controlled via `value` / `onChange`.
 * @example <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }]} />
 */
export default function Tabs({ tabs, value, onChange, className }) {
  const id = useId();
  const refs = useRef([]);
  const onKey = (e, i) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    refs.current[next]?.focus();
    onChange(tabs[next].value);
  };
  return (
    <div role="tablist" className={cx('flex gap-xl border-b border-border overflow-x-auto scrollbar-none', className)}>
      {tabs.map((t, i) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => (refs.current[i] = el)}
            role="tab"
            type="button"
            id={`${id}-${t.value}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(t.value)}
            className={cx('relative py-md font-navigation text-navigation whitespace-nowrap transition-colors duration-state-change', active ? 'text-primary' : 'text-logo-slate hover:text-on-surface')}
          >
            {t.label}
            <span className={cx('absolute left-0 right-0 -bottom-px h-0.5 bg-primary origin-left transition-transform duration-surface-enter ease-surface-enter', active ? 'scale-x-100' : 'scale-x-0')} />
          </button>
        );
      })}
    </div>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.node.isRequired })).isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  className: PropTypes.string,
};
