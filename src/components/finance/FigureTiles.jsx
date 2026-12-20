import { useState } from 'react';
import useAsync from '../../hooks/useAsync';
import AsyncState from '../ui/AsyncState';
import Field from '../ui/Field';
import StatCard from '../portal/StatCard';
import { reportsApi } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

const isoDay = (d) => d.toISOString().slice(0, 10);
const n = (v) => new Intl.NumberFormat('en-ZA').format(v);

/** Headline numbers for a date range: sales, orders, vendors, customers, stock, shipments, returns, settlements and Martify revenue. */
export default function FigureTiles() {
  const today = new Date();
  const [range, setRange] = useState({ from: isoDay(new Date(today.getTime() - 29 * 86400000)), to: isoDay(today) });
  const invalid = range.from > range.to;
  const query = useAsync(() => (invalid ? Promise.resolve(null) : reportsApi.figures(range)), [range.from, range.to]);
  const set = (k) => (e) => setRange((r) => ({ ...r, [k]: e.target.value }));
  return (
    <section aria-labelledby="figs" className="space-y-md">
      <div className="flex flex-wrap items-end justify-between gap-md">
        <h2 id="figs" className="font-title text-title-md text-on-surface">Business figures</h2>
        <div className="flex gap-md"><Field label="From" type="date" value={range.from} max={range.to} onChange={set('from')} /><Field label="To" type="date" value={range.to} min={range.from} onChange={set('to')} error={invalid ? 'Check the dates.' : undefined} /></div>
      </div>
      <AsyncState query={query}>
        {(f) => f && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard icon="payments" label="Net sales" value={formatRand(f.sales)} hint={`Delivered, after ${formatRand(f.refunds)} of refunds`} />
            <StatCard icon="shopping_bag" label="Paid orders" value={n(f.orders)} />
            <StatCard icon="savings" label="Martify revenue" value={formatRand(f.martifyRevenue)} hint="After PayFast, Retail Point and courier costs" />
            <StatCard icon="request_quote" label="Vendor payouts" value={formatRand(f.settlementsWaiting.amount)} hint={`Waiting (${f.settlementsWaiting.count}). Paid in range: ${formatRand(f.settlementsPaid.amount)}`} />
            <StatCard icon="store" label="Active vendors" value={n(f.activeVendors)} />
            <StatCard icon="group" label="Customers" value={n(f.customers)} hint={`${n(f.newCustomers)} new in range`} />
            <StatCard icon="storefront" label="Retail Points" value={n(f.retailPoints)} />
            <StatCard icon="warehouse" label="Warehouse stock" value={`${n(f.warehouseUnits)} units`} hint={formatRand(f.warehouseStockValue)} />
            <StatCard icon="local_shipping" label="Shipments in progress" value={n(f.pendingShipments)} />
            <StatCard icon="assignment_return" label="Returns waiting" value={n(f.pendingReturns)} />
          </div>
        )}
      </AsyncState>
    </section>
  );
}
