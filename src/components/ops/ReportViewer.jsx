import { useState } from 'react';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AsyncState from '../ui/AsyncState';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Tabs from '../ui/Tabs';
import EmptyState from '../ui/EmptyState';
import DataTable from '../portal/DataTable';
import StatCard from '../portal/StatCard';
import { inventoryReports } from '../../services/logisticsApi';

const REPORTS = [
  { value: 'stock', label: 'Stock', dates: false },
  { value: 'movements', label: 'Stock movements', dates: true },
  { value: 'inbound', label: 'Inbound shipments', dates: true },
  { value: 'transfers', label: 'Transfers', dates: true },
  { value: 'retail-points', label: 'Retail Points', dates: true },
];
const nice = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/** Inventory and logistics reports from the API with a CSV download. Each role only sees what the API allows it. */
export default function ReportViewer({ names = REPORTS.map((r) => r.value) }) {
  const list = REPORTS.filter((r) => names.includes(r.value));
  const [name, setName] = useState(list[0].value);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const def = list.find((r) => r.value === name);
  const params = { ...(def.dates && from ? { from } : {}), ...(def.dates && to ? { to } : {}) };
  const query = useAsync(() => inventoryReports.get(name, params), [name, from, to]);
  const [run, busy] = useAction();
  return (
    <div className="space-y-lg">
      <Tabs value={name} onChange={setName} tabs={list.map(({ value, label }) => ({ value, label }))} />
      <div className="flex flex-wrap items-end gap-md">
        {def.dates && (
          <>
            <Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}
        <Button variant="secondary" icon="download" loading={busy === 'csv'} onClick={() => run('csv', () => inventoryReports.csv(name, params))}>Download CSV</Button>
      </div>
      <AsyncState query={query}>
        {(r) => (
          <div className="space-y-lg">
            {r.summary && Object.keys(r.summary).length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
                {Object.entries(r.summary).map(([k, v], i) => <StatCard key={k} index={i} icon="analytics" label={nice(k)} value={typeof v === 'number' ? v.toLocaleString('en-ZA') : String(v ?? '–')} />)}
              </div>
            )}
            {r.rows.length === 0 ? <EmptyState icon="table_chart" title="No rows for this report">Change the dates or try another report.</EmptyState> : (
              <DataTable rows={r.rows.map((row, i) => ({ id: i, ...row }))} columns={r.columns.map((c) => ({ key: c.key, header: c.label }))} pageSize={25} minWidth={720} />
            )}
          </div>
        )}
      </AsyncState>
    </div>
  );
}
