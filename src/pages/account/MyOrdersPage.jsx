import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalSidebar from '../../components/layout/PortalSidebar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getMyOrders } from '../../services/apiStubs';
import { productById } from '../../data/mockProducts';
import { formatDate, formatRand } from '../../utils/format';

const FILTERS = [
  { value: 'all', label: 'All orders' },
  { value: 'active', label: 'In progress' },
  { value: 'done', label: 'Completed' },
  { value: 'issues', label: 'Cancelled & failed' },
];

const isDone = (s) => ['Delivered', 'Collected'].includes(s);
const isIssue = (s) => /cancel|fail|refund/i.test(s);

/** Account › My Orders: master orders with their vendor shipments. */
export default function MyOrdersPage() {
  usePageTitle('My Orders');
  const { data, loading } = useAsync(() => getMyOrders(), []);
  const [filter, setFilter] = useState('all');

  const orders = useMemo(
    () => (data ?? []).filter((o) => filter === 'all' || (filter === 'done' ? isDone(o.status) : filter === 'issues' ? isIssue(o.status) : !isDone(o.status) && !isIssue(o.status))),
    [data, filter],
  );

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
      <PortalSidebar className="lg:col-span-3 bg-surface border border-border rounded-lg p-lg space-y-xl" />
      <div className="lg:col-span-9 min-w-0">
        <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-lg">My Orders</h1>
        <Tabs tabs={FILTERS} value={filter} onChange={setFilter} className="mb-xl" />
        {loading ? (
          <div className="space-y-md">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
        ) : orders.length === 0 ? (
          <EmptyState icon="receipt_long" title="No orders here yet" action={<Button to="/shop">Start shopping</Button>} />
        ) : (
          <ul className="space-y-md">
            {orders.map((o, i) => {
              const items = o.subOrders.flatMap((s) => s.items);
              return (
                <li key={o.id} className="stagger-item bg-surface border border-border rounded-md p-lg sm:p-xl hover:border-primary transition-colors duration-state-change" style={{ '--i': i }}>
                  <div className="flex flex-wrap items-start justify-between gap-md mb-md">
                    <div>
                      <p className="font-title text-body-medium text-on-surface tabular-nums">Order #{o.id}</p>
                      <p className="font-label text-label text-logo-slate">Placed {formatDate(o.placedAt)} · {o.fulfilment === 'retail-point' ? 'Retail Point collection' : 'Home delivery'} · {o.subOrders.length} shipment{o.subOrders.length > 1 ? 's' : ''}</p>
                    </div>
                    <Badge tone={isIssue(o.status) ? 'danger' : isDone(o.status) ? 'success' : 'info'}>{o.status}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-md">
                    <div className="flex -space-x-sm">
                      {items.slice(0, 4).map((it) => (
                        <img key={it.productId + (it.variant ?? '')} src={productById[it.productId]?.images[0]} alt={it.name} className="w-12 h-12 rounded-full border-2 border-surface object-cover bg-muted" />
                      ))}
                      {items.length > 4 && <span className="w-12 h-12 rounded-full border-2 border-surface bg-muted inline-flex items-center justify-center font-label text-label">+{items.length - 4}</span>}
                    </div>
                    <div className="flex items-center gap-lg">
                      <span className="font-title text-title-md tabular-nums">{formatRand(o.totals.total)}</span>
                      <Button variant="secondary" size="sm" to={`/account/orders/${o.id}`}>View details</Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-xl font-body text-body-sm text-logo-slate">Need to send something back? <Link to="/account/returns/new" className="text-primary underline decoration-dotted">Start a return</Link></p>
      </div>
    </main>
  );
}
