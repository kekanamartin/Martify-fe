import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AsyncState from '../ui/AsyncState';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Field from '../ui/Field';
import StatCard from './StatCard';
import ColumnChart from './ColumnChart';
import { formatRand, plural } from '../../utils/format';

const GROUPS = [
  { value: 'day', label: 'By day' },
  { value: 'month', label: 'By month' },
  { value: 'product', label: 'By product' },
  { value: 'category', label: 'By category' },
  { value: 'status', label: 'By status' },
];

const isoDay = (d) => d.toISOString().slice(0, 10);

/** Sales report with date range, grouping, optional vendor filter, totals, a table and CSV download. */
export default function SalesReport({ load, downloadCsv, showVendor = false, vendors = [], showCommission = true }) {
  const today = new Date();
  const [filters, setFilters] = useState({ from: isoDay(new Date(today.getTime() - 29 * 86400000)), to: isoDay(today), groupBy: 'day', vendor: '' });
  const query = useAsync(() => load({ from: filters.from, to: filters.to, groupBy: filters.groupBy === 'vendor' ? 'day' : filters.groupBy, vendor: filters.vendor || undefined }), [filters]);
  const [run, busy] = useAction();
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const invalid = filters.from > filters.to;

  return (
    <div className="space-y-lg">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-md items-end bg-surface border border-border rounded-md p-lg">
        <Field label="From" type="date" value={filters.from} max={filters.to} onChange={set('from')} />
        <Field label="To" type="date" value={filters.to} min={filters.from} onChange={set('to')} />
        <Field as="select" label="Group" value={filters.groupBy} onChange={set('groupBy')}>
          {GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          {showVendor && <option value="vendor">By vendor</option>}
        </Field>
        {showVendor ? (
          <Field as="select" label="Vendor" value={filters.vendor} onChange={set('vendor')}>
            <option value="">All vendors</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </Field>
        ) : <span />}
        <Button variant="secondary" icon="download" disabled={invalid} loading={busy === 'csv'} onClick={() => run('csv', () => downloadCsv({ from: filters.from, to: filters.to, groupBy: filters.groupBy, vendor: filters.vendor || undefined }), 'Report downloaded.')}>Download CSV</Button>
      </div>
      {invalid && <p role="alert" className="font-label text-label text-error">The start date must be before the end date.</p>}
      <AsyncState query={query} rows={3}>
        {(r) => {
          const t = r.totals;
          const chart = filters.groupBy === 'day' ? r.rows.map((x) => ({ label: x.label.slice(8), detail: x.label, value: x.netSales })) : [];
          return (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-lg">
                <StatCard index={0} icon="payments" label="Net sales" value={formatRand(t.netSales)} hint={`${plural(t.orders, 'order')}, ${plural(t.parcels, 'parcel')}, ${plural(t.units, 'unit')}`} />
                <StatCard index={1} icon="sell" label="Coupon discounts" value={formatRand(t.discounts)} hint={`Gross ${formatRand(t.grossSales)}`} />
                <StatCard index={2} icon="receipt_long" label="VAT included" value={formatRand(t.vatIncluded)} hint="VAT-registered vendors only" />
                {showCommission ? <StatCard index={3} icon="percent" label="Commission" value={formatRand(t.commission)} hint={`Vendor earnings ${formatRand(t.vendorEarnings)}`} /> : <StatCard index={3} icon="account_balance_wallet" label="Your earnings" value={formatRand(t.vendorEarnings)} hint={`After commission ${formatRand(t.commission)}`} />}
              </div>
              {chart.length > 1 && <ColumnChart data={chart} title="Net sales per day" format={formatRand} />}
              {r.rows.length === 0 ? (
                <EmptyState icon="bar_chart" title="No sales in this period">Change the dates to see other sales. Unpaid and cancelled orders are not counted.</EmptyState>
              ) : (
                <div className="bg-surface border border-border rounded-md overflow-x-auto">
                  <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 640 }}>
                    <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr>
                      <th className="px-lg py-md font-normal">Group</th><th className="px-lg py-md font-normal text-right">Orders</th><th className="px-lg py-md font-normal text-right">Parcels</th><th className="px-lg py-md font-normal text-right">Units</th>
                      <th className="px-lg py-md font-normal text-right">Gross</th><th className="px-lg py-md font-normal text-right">Discounts</th><th className="px-lg py-md font-normal text-right">Net</th>
                      <th className="px-lg py-md font-normal text-right">VAT incl.</th>{showCommission && <th className="px-lg py-md font-normal text-right">Commission</th>}<th className="px-lg py-md font-normal text-right">Earnings</th>
                    </tr></thead>
                    <tbody className="divide-y divide-border">
                      {r.rows.map((x) => (
                        <tr key={x.key}>
                          <td className="px-lg py-md">{x.label}</td>
                          {[x.orders, x.parcels, x.units].map((v, i) => <td key={i} className="px-lg py-md text-right tabular-nums">{v}</td>)}
                          {[x.grossSales, x.discounts, x.netSales, x.vatIncluded].map((v, i) => <td key={i} className="px-lg py-md text-right tabular-nums">{formatRand(v)}</td>)}
                          {showCommission && <td className="px-lg py-md text-right tabular-nums">{formatRand(x.commission)}</td>}
                          <td className="px-lg py-md text-right tabular-nums">{formatRand(x.vendorEarnings)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          );
        }}
      </AsyncState>
    </div>
  );
}

SalesReport.propTypes = {
  load: PropTypes.func.isRequired,
  downloadCsv: PropTypes.func.isRequired,
  showVendor: PropTypes.bool,
  vendors: PropTypes.array,
  showCommission: PropTypes.bool,
};
