import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Rounds a max value up to a clean axis top (1, 2, 2.5, 5 × 10^n). */
function niceMax(v) {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exp >= v);
  return step * exp;
}

/** One label style per axis: compact (5K / 10K) once the axis reaches 10 000, else in full. */
const axisLabel = (max) => (n) => (max >= 10000 ? (n === 0 ? '0' : `${+(n / 1000).toFixed(1)}K`) : n.toLocaleString('en-ZA'));

/**
 * Single-series column chart (one hue: Martify primary). Each column is its own
 * focusable hit target with a tooltip; a "Table" toggle shows the same data as a table.
 * Follows the dataviz mark specs: ≤24px columns, 4px rounded data-end, hairline grid.
 *
 * @param {Object} props
 * @param {{label: string, value: number, detail?: string}[]} props.data
 * @param {(v: number) => string} props.format Value formatter for tooltips and table
 * @param {string} props.title Accessible name (also the table caption)
 * @param {number} [props.height=200]
 * @param {number} [props.labelEvery=1] Show every nth x-axis label
 */
export default function ColumnChart({ data, format, title, height = 200, labelEvery = 1 }) {
  const [active, setActive] = useState(null);
  const [table, setTable] = useState(false);
  const max = useMemo(() => niceMax(Math.max(...data.map((d) => d.value))), [data]);
  const ticks = [0, max / 2, max];
  const tickLabel = axisLabel(max);

  return (
    <figure className="space-y-sm">
      <div className="flex justify-end">
        <div role="group" aria-label="Chart view" className="inline-flex rounded-full bg-muted p-[2px] font-label text-label">
          {['Chart', 'Table'].map((v) => (
            <button key={v} type="button" aria-pressed={(v === 'Table') === table} onClick={() => setTable(v === 'Table')} className={cx('px-md py-[2px] rounded-full transition-colors duration-state-change', (v === 'Table') === table ? 'bg-surface text-on-surface shadow-sm' : 'text-logo-slate')}>
              {v}
            </button>
          ))}
        </div>
      </div>

      {table ? (
        <div className="max-h-[260px] overflow-auto rounded-md border border-border">
          <table className="w-full text-left font-body text-body-sm">
            <caption className="sr-only">{title}</caption>
            <thead className="sticky top-0 bg-surface font-label text-label text-logo-slate"><tr><th className="px-md py-sm font-normal">Day</th><th className="px-md py-sm font-normal text-right">Value</th></tr></thead>
            <tbody className="divide-y divide-border">
              {data.map((d) => <tr key={d.label}><td className="px-md py-xs">{d.detail ?? d.label}</td><td className="px-md py-xs text-right tabular-nums">{format(d.value)}</td></tr>)}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-sm" role="img" aria-label={`${title}. Use the Table view for exact values.`}>
          {/* y-axis */}
          <div className="relative w-9 font-label text-[11px] text-logo-slate tabular-nums" style={{ height }} aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / max) * 100}%` }}>{tickLabel(t)}</span>
            ))}
          </div>
          {/* plot */}
          <div className="relative min-w-0" style={{ height }} onMouseLeave={() => setActive(null)}>
            {ticks.map((t) => <span key={t} aria-hidden="true" className="absolute inset-x-0 h-px bg-border" style={{ top: `${100 - (t / max) * 100}%` }} />)}
            <div className="absolute inset-0 flex items-end">
              {data.map((d, i) => (
                <button
                  key={d.label + i}
                  type="button"
                  aria-label={`${d.detail ?? d.label}: ${format(d.value)}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="group relative flex-1 h-full flex items-end justify-center focus-visible:outline-none"
                >
                  <span
                    className={cx('block w-full max-w-[24px] mx-px rounded-t-[4px] transition-[height,background-color] duration-surface-enter', active === i ? 'bg-secondary' : 'bg-primary', 'group-focus-visible:ring-2 group-focus-visible:ring-tertiary')}
                    style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
                  />
                </button>
              ))}
            </div>
            {active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-surface border border-border shadow-md px-md py-xs whitespace-nowrap animate-fade-in"
                style={{ left: `${((active + 0.5) / data.length) * 100}%`, top: `${Math.max(8, 100 - (data[active].value / max) * 100)}%`, marginTop: -6 }}
              >
                <strong className="block font-body text-body-medium text-on-surface tabular-nums">{format(data[active].value)}</strong>
                <span className="block font-label text-label text-logo-slate">{data[active].detail ?? data[active].label}</span>
              </div>
            )}
          </div>
          {/* x-axis */}
          <span aria-hidden="true" />
          <div className="flex font-label text-[11px] text-logo-slate mt-xs" aria-hidden="true">
            {data.map((d, i) => <span key={d.label + i} className="flex-1 min-w-0 text-center truncate">{i % labelEvery === 0 || i === data.length - 1 ? d.label : ''}</span>)}
          </div>
        </div>
      )}
    </figure>
  );
}

ColumnChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string.isRequired, value: PropTypes.number.isRequired, detail: PropTypes.string })).isRequired,
  format: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  height: PropTypes.number,
  labelEvery: PropTypes.number,
};
