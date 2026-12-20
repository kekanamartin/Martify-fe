import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AsyncState from '../ui/AsyncState';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Icon from '../ui/Icon';
import { reportsApi } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

const isoDay = (d) => d.toISOString().slice(0, 10);
const cell = (col, v) => {
  if (v === null || v === undefined || v === '') return '–';
  if (col.type === 'money') return formatRand(v);
  if (col.type === 'int') return new Intl.NumberFormat('en-ZA').format(v);
  return v;
};

/** Pick a report, set the dates, read it on screen and download it as CSV or Excel. "scope" is "admin" or "vendor". */
export default function ReportsHub({ scope }) {
  const today = new Date();
  const [key, setKey] = useState('');
  const [range, setRange] = useState({ from: isoDay(new Date(today.getTime() - 29 * 86400000)), to: isoDay(today) });
  const list = useAsync(() => reportsApi.list(scope), [scope]);
  const active = key || list.data?.items?.[0]?.key || '';
  const invalid = range.from > range.to;
  const report = useAsync(() => (active && !invalid ? reportsApi.run(scope, active, range) : Promise.resolve(null)), [scope, active, range.from, range.to]);
  const [run, busy] = useAction();
  const set = (k) => (e) => setRange((r) => ({ ...r, [k]: e.target.value }));
  return (
    <div className="space-y-lg">
      <AsyncState query={list}>
        {(l) => (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-md items-end bg-surface border border-border rounded-md p-lg">
            <Field as="select" label="Report" value={active} onChange={(e) => setKey(e.target.value)} className="md:col-span-2">
              {Object.entries(l.items.reduce((m, r) => ({ ...m, [r.group]: [...(m[r.group] ?? []), r] }), {})).map(([g, rs]) => <optgroup key={g} label={g}>{rs.map((r) => <option key={r.key} value={r.key}>{r.title}</option>)}</optgroup>)}
            </Field>
            <Field label="From" type="date" value={range.from} max={range.to} onChange={set('from')} />
            <Field label="To" type="date" value={range.to} min={range.from} onChange={set('to')} error={invalid ? 'The start date must be before the end date.' : undefined} />
          </div>
        )}
      </AsyncState>
      {active && !invalid && (
        <AsyncState query={report}>
          {(r) => r && (
            <div className="space-y-md">
              <div className="flex flex-wrap items-start justify-between gap-md">
                <div className="min-w-0"><h2 className="font-title text-title-md text-on-surface">{r.title}</h2><p className="font-body text-body-sm text-logo-slate max-w-3xl">{r.basis}</p></div>
                <div className="flex gap-sm">
                  <Button variant="secondary" icon="download" loading={busy === 'csv'} onClick={() => run('csv', () => reportsApi.download(scope, active, 'csv', range), 'CSV downloaded.')}>CSV</Button>
                  <Button variant="secondary" icon="table_view" loading={busy === 'xlsx'} onClick={() => run('xlsx', () => reportsApi.download(scope, active, 'xlsx', range), 'Excel file downloaded.')}>Excel</Button>
                </div>
              </div>
              {r.checks.length > 0 && (
                <div className={`rounded-md border p-md flex gap-sm items-start ${r.allChecksPass ? 'border-success' : 'border-error'}`} role="status">
                  <Icon name={r.allChecksPass ? 'verified' : 'warning'} className={`text-title-md ${r.allChecksPass ? 'text-success' : 'text-error'}`} />
                  <div className="font-body text-body-sm">
                    <p className="font-medium text-on-surface">{r.allChecksPass ? 'The totals agree with the records.' : 'Some totals do not agree with the records.'}</p>
                    <ul className="text-logo-slate">{r.checks.map((c) => <li key={c.label}>{c.ok ? '✓' : '✗'} {c.label}{c.ok ? '' : `: report ${formatRand(c.report)}, records ${formatRand(c.source)}`}</li>)}</ul>
                  </div>
                </div>
              )}
              {r.rows.length === 0 ? <p className="font-body text-body-sm text-logo-slate bg-surface border border-border rounded-md p-lg">Nothing to show for these dates.</p> : (
                <div className="bg-surface border border-border rounded-md overflow-x-auto">
                  <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 640 }}>
                    <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr>{r.columns.map((c) => <th key={c.key} className={`px-lg py-md font-normal ${c.type === 'text' ? '' : 'text-right'}`}>{c.label}</th>)}</tr></thead>
                    <tbody className="divide-y divide-border">
                      {r.rows.map((row, i) => <tr key={i}>{r.columns.map((c) => <td key={c.key} className={`px-lg py-md ${c.type === 'text' ? '' : 'text-right tabular-nums'}`}>{cell(c, row[c.key])}</td>)}</tr>)}
                      <tr className="font-medium bg-muted/30">{r.columns.map((c, i) => <td key={c.key} className={`px-lg py-md ${c.type === 'text' ? '' : 'text-right tabular-nums'}`}>{i === 0 ? 'Total' : cell(c, r.totals[c.key])}</td>)}</tr>
                    </tbody>
                  </table>
                </div>
              )}
              <p className="font-label text-label text-logo-slate">Made {r.generatedAt}. Dates are South African dates.</p>
            </div>
          )}
        </AsyncState>
      )}
    </div>
  );
}
ReportsHub.propTypes = { scope: PropTypes.oneOf(['admin', 'vendor']).isRequired };
