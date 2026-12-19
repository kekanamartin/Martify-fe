import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import StatusBadge from '../../components/portal/StatusBadge';
import ColumnChart from '../../components/portal/ColumnChart';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorDashboard } from '../../services/vendorApi';
import { formatDate, formatRand, plural } from '../../utils/format';

/** Time left until the dispatch cut-off, e.g. "3 h 20 min" or "Overdue". */
function dueIn(iso) {
  if (!iso) return '—';
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (mins < 0) return 'Overdue';
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`;
}

/** Vendor Central dashboard (Stitch "Vendor Dashboard (Sales Overview)"). */
export default function VendorDashboardPage() {
  usePageTitle('Vendor Dashboard');
  const { data, loading } = useAsync(() => getVendorDashboard(), []);
  const last14 = (data?.dailySales ?? []).slice(-14).map((d) => ({
    label: formatDate(d.date, { day: 'numeric' }),
    detail: formatDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }),
    value: d.amount,
  }));

  return (
    <PortalPage
      title="Sales overview"
      description={data ? `${data.profile.storeName} · ${data.products.published} live products, ${data.products.pending} waiting for Martify review, ${data.products.drafts} drafts. Sales figures start with orders (next release).` : 'Loading…'}
      actions={<Button icon="add" to="/vendor/products/new">Add product</Button>}
    >
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-md sm:gap-lg">
        {loading || !data ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard index={0} icon="payments" label="Gross sales (30 days)" value={formatRand(data.gross30).replace('.00', '')} hint={`${data.orders30} orders`} to="/vendor/reports" />
            <StatCard index={1} icon="local_shipping" label="Orders to pack" value={data.toProcess.length} hint={data.toProcess.length ? 'Pack and hand to Shipday' : 'All caught up'} to="/vendor/orders" />
            <StatCard index={2} icon="account_balance_wallet" label="Available for payout" value={formatRand(data.available)} hint={`${formatRand(data.pending)} still clearing`} to="/vendor/payouts" />
            <StatCard index={3} icon="inventory" label="Low stock" value={data.lowStock.length} hint={data.lowStock.length ? 'Restock soon' : 'Stock looks healthy'} to="/vendor/inventory" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
        <section className="xl:col-span-2 bg-surface border border-border rounded-md p-lg sm:p-xl">
          <header className="flex flex-wrap items-baseline justify-between gap-sm mb-sm">
            <h2 className="font-title text-title-md text-on-surface">Daily sales, last 14 days</h2>
            {data && <p className="font-body text-body-sm text-logo-slate tabular-nums">Total {formatRand(last14.reduce((s, d) => s + d.value, 0))}</p>}
          </header>
          {loading || !data ? <Skeleton className="h-[220px]" /> : <ColumnChart data={last14} format={formatRand} title="Daily gross sales in rand, last 14 days" labelEvery={2} />}
        </section>

        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
          <h2 className="font-title text-title-md text-on-surface">Needs your attention</h2>
          {loading || !data ? (
            <Skeleton className="h-32" />
          ) : (
            <ul className="space-y-sm font-body text-body-sm">
              {[
                data.lowStock.length > 0 && { to: '/vendor/inventory', icon: 'inventory', text: `${plural(data.lowStock.length, 'product')} running low` },
                data.unansweredReviews > 0 && { to: '/vendor/reviews', icon: 'rate_review', text: `${plural(data.unansweredReviews, 'review')} waiting for a reply` },
                data.returnsToReview > 0 && { to: '/vendor/returns', icon: 'assignment_return', text: `${plural(data.returnsToReview, 'return')} inspected, decision needed` },
                { to: '/vendor/pricing', icon: 'sell', text: 'Nominate a product for One Day Only' },
              ].filter(Boolean).map((a) => (
                <li key={a.to}>
                  <Link to={a.to} className="flex items-center gap-md rounded-md bg-muted px-md py-sm hover:text-primary transition-colors duration-state-change">
                    <Icon name={a.icon} className="text-title-md text-primary" /><span className="flex-1">{a.text}</span><Icon name="chevron_right" className="text-body" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="bg-surface border border-border rounded-md overflow-hidden">
        <header className="flex items-center justify-between gap-md px-lg py-md border-b border-border">
          <h2 className="font-title text-title-md text-on-surface">Orders to pack and hand over</h2>
          <Link to="/vendor/orders" className="font-navigation text-navigation text-primary hover:underline">All orders</Link>
        </header>
        {loading || !data ? (
          <div className="p-lg"><Skeleton className="h-20" /></div>
        ) : data.toProcess.length === 0 ? (
          <p className="px-lg py-xl font-body text-body-sm text-logo-slate text-center">Nothing to pack right now. Martify warehouse orders are handled for you.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.toProcess.map((o) => (
              <li key={o.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1.4fr_auto_auto] items-center gap-x-lg gap-y-xs px-lg py-md">
                <div>
                  <p className="font-body text-body-medium tabular-nums">#{o.id}</p>
                  <p className="font-label text-label text-logo-slate">{o.customer}</p>
                </div>
                <p className="hidden md:block font-body text-body-sm text-on-surface truncate">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
                <div className="justify-self-end md:justify-self-auto text-right">
                  <StatusBadge status={o.status} size="sm" />
                  <p className="font-label text-label text-tertiary mt-xs">Due in {dueIn(o.dispatchBy)}</p>
                </div>
                <Button size="sm" to={`/vendor/orders/${o.id}`} className="col-span-2 md:col-span-1 justify-self-start">Process</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PortalPage>
  );
}
