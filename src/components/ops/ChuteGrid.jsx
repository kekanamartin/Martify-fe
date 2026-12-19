import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Cage fill per sort chute. Turns amber at 75% so the cage is swapped before it overflows. */
export default function ChuteGrid({ chutes, highlight }) {
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-4 gap-sm">
      {chutes.map((c) => {
        const pct = Math.min(100, Math.round((c.filled / c.capacity) * 100));
        return (
          <li key={c.id} className={cx('rounded-md border p-md space-y-xs', highlight === c.id ? 'border-primary ring-2 ring-primary animate-scale-in' : 'border-border')}>
            <div className="flex items-baseline justify-between gap-xs"><span className="font-title text-title-md tabular-nums">{c.id}</span><span className="font-label text-label text-logo-slate tabular-nums">{c.filled}/{c.capacity}</span></div>
            <p className="font-body text-body-sm text-on-surface line-clamp-2 min-h-[2.5em]">{c.destination}</p>
            <div className="h-2 rounded-full bg-muted overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={c.capacity} aria-valuenow={c.filled} aria-label={`${c.id} cage fill`}>
              <div className={cx('h-full rounded-full', pct >= 75 ? 'bg-[#9A6700]' : 'bg-primary')} style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

ChuteGrid.propTypes = { chutes: PropTypes.array.isRequired, highlight: PropTypes.string };
