import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getVendorOrders } from '../../services/vendorApi';
import { formatDateTime, formatRand } from '../../utils/format';

const TO_PACK = ['Awaiting vendor processing', 'Processing'];
const DONE = ['Delivered', 'Collected'];

/** Vendor › Incoming orders (Stitch "Incoming Orders"). Each row is one vendor sub-order. */
export default function VendorOrdersPage() {
  usePageTitle('Incoming Orders');
  const { data, loading } = useAsync(() => getVendorOrders(), []);
  const [tab, setTab] = useState('pack');
  const groups = useMemo(() => {
    const list = data ?? [];
    return {
      pack: list.filter((o) => o.fulfilment === 'vendor' && TO_PACK.includes(o.status)),
      transit: list.filter((o) => !TO_PACK.includes(o.status) && !DONE.includes(o.status) && o.status !== 'Cancelled'),
      done: list.filter((o) => DONE.includes(o.status) || o.status === 'Cancelled'),
      all: list,
    };
  }, [data]);
  const list = groups[tab];

  return (
    <PortalPage title="Incoming orders" description="Pack orders you ship yourself. Martify warehouse orders are shown for your records.">
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'pack', label: `To pack (${groups.pack.length})` },
        { value: 'transit', label: `On the way (${groups.transit.length})` },
        { value: 'done', label: `Completed (${groups.done.length})` },
        { value: 'all', label: 'All' },
      ]} />
      {loading ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <EmptyState icon="inventory" title={tab === 'pack' ? 'Nothing to pack' : 'No orders here'}>New orders for products you ship yourself will appear here.</EmptyState>
      ) : (
        <ul className="bg-surface border border-border rounded-md divide-y divide-border overflow-hidden">
          {list.map((o) => (
            <li key={o.id}>
              <Link to={`/vendor/orders/${o.id}`} className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_1.4fr_1fr_auto_auto] items-center gap-x-lg gap-y-xs p-lg hover:bg-muted/40 transition-colors duration-state-change">
                <div className="min-w-0">
                  <p className="font-body text-body-medium tabular-nums">#{o.id}</p>
                  <p className="font-label text-label text-logo-slate">{formatDateTime(o.placedAt)} · {o.customer}</p>
                </div>
                <p className="hidden lg:block font-body text-body-sm text-on-surface truncate">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
                <p className="hidden lg:block font-body text-body-sm text-logo-slate truncate">{o.destination}</p>
                <div className="flex flex-col items-end gap-xs">
                  <StatusBadge status={o.status} size="sm" />
                  <Badge tone={o.fulfilment === 'vendor' ? 'outline' : 'muted'} size="sm">{o.fulfilment === 'vendor' ? 'You ship' : 'Martify warehouse'}</Badge>
                </div>
                <p className="col-span-2 lg:col-span-1 font-body text-body-medium tabular-nums lg:text-right">{formatRand(o.items.reduce((s, i) => s + i.price * i.qty, 0))}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PortalPage>
  );
}
