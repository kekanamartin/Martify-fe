import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import ColumnChart from '../../components/portal/ColumnChart';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorReports } from '../../services/vendorApi';
import { formatDate, formatRand } from '../../utils/format';

const pct = (n) => `${n.toFixed(1)}%`;

/** Sales reports (Stitch "Sales Reports"): period tabs, KPIs, daily chart, product table. */
export default function VendorReportsPage() {
  usePageTitle('Sales Reports');
  const [range, setRange] = useState('30d');
  const { data, loading } = useAsync(() => getVendorReports(range), [range]);
  const chart = (data?.dailySales ?? []).map((d) => ({ label: formatDate(d.date, { day: 'numeric' }), detail: formatDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }), value: d.amount }));

  return (
    <PortalPage title="Sales reports" description="How your products are selling on Martify.">
      <Tabs value={range} onChange={setRange} tabs={[{ value: '30d', label: 'Last 30 days' }, { value: '90d', label: 'Last 90 days' }, { value: 'ytd', label: 'This year' }]} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-lg">
        {loading || !data ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard index={0} icon="payments" label="Revenue" value={formatRand(data.revenue).replace('.00', '')} hint={`${data.orders} orders`} />
            <StatCard index={1} icon="shopping_bag" label="Average order" value={formatRand(data.aov)} />
            <StatCard index={2} icon="ads_click" label="Conversion" value={pct(data.conversion)} hint="Orders ÷ product views" />
            <StatCard index={3} icon="storefront" label="Retail Point share" value={pct(data.retailPointShare * 100)} hint={`Return rate ${pct(data.returnRate)}`} />
          </>
        )}
      </div>

      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
        <h2 className="font-title text-title-md text-on-surface mb-sm">Daily sales, last 30 days</h2>
        {loading || !data ? <Skeleton className="h-[220px]" /> : <ColumnChart data={chart} format={formatRand} title="Daily gross sales in rand, last 30 days" labelEvery={5} />}
      </section>

      <section className="bg-surface border border-border rounded-md overflow-x-auto">
        <h2 className="font-title text-title-md text-on-surface px-lg py-md border-b border-border">Top products</h2>
        {loading || !data ? <div className="p-lg"><Skeleton className="h-24" /></div> : (
          <table className="w-full min-w-[600px] text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>{['Product', 'Views', 'Units', 'Revenue', 'Retail Point', 'Returns'].map((h, i) => <th key={h} scope="col" className={`px-lg py-md font-normal ${i ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...data.products].sort((a, b) => b.revenue - a.revenue).map((p) => (
                <tr key={p.productId}>
                  <td className="px-lg py-md text-on-surface">{p.name}</td>
                  <td className="px-lg py-md text-right tabular-nums">{p.views.toLocaleString('en-ZA')}</td>
                  <td className="px-lg py-md text-right tabular-nums">{p.units}</td>
                  <td className="px-lg py-md text-right tabular-nums">{formatRand(p.revenue)}</td>
                  <td className="px-lg py-md text-right tabular-nums">{pct(p.retailPointShare * 100)}</td>
                  <td className="px-lg py-md text-right tabular-nums">{p.returns}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </PortalPage>
  );
}
