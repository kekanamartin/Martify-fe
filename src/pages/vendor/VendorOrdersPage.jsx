import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Badge from '../../components/ui/Badge';
import Field from '../../components/ui/Field';
import Tabs from '../../components/ui/Tabs';
import { shopApi } from '../../services/shopApi';
import { statusTone } from '../../utils/status';
import { formatDateTime, formatRand } from '../../utils/format';

const VIEWS = [
  { value: 'to_process', label: 'To process' },
  { value: 'open', label: 'In progress' },
  { value: 'done', label: 'Completed' },
  { value: 'all', label: 'All' },
];

/** Vendor › Incoming orders: this store's parcels only, filtered and paged by the server. */
export default function VendorOrdersPage() {
  usePageTitle('Incoming Orders');
  const navigate = useNavigate();
  const [view, setView] = useState('to_process');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounce(q, 300).trim();
  const query = useAsync(() => shopApi.vendorOrders({ view, q: search || undefined, page, pageSize: 15 }), [view, search, page]);

  const columns = [
    { key: 'n', header: 'Parcel', render: (o) => <><span className="font-medium tabular-nums">{o.subOrderNumber}</span><span className="block font-label text-label text-logo-slate">{formatDateTime(o.placedAt)}</span></> },
    { key: 'items', header: 'Items', render: (o) => `${o.items.reduce((s, i) => s + i.quantity, 0)} · ${o.items[0]?.name ?? ''}${o.items.length > 1 ? ` +${o.items.length - 1}` : ''}` },
    { key: 'to', header: 'Ship to', render: (o) => (o.destination.type === 'home' ? `${o.destination.suburb ? `${o.destination.suburb}, ` : ''}${o.destination.city}` : `Retail Point: ${o.destination.retailPoint.name}`) },
    { key: 'f', header: 'Fulfilment', render: (o) => (o.fulfilment === 'warehouse' ? 'Martify warehouse' : 'You ship') },
    { key: 's', header: 'Status', render: (o) => <Badge tone={statusTone(o.status)} size="sm">{o.statusLabel}</Badge> },
    { key: 'a', header: 'Your amount', align: 'right', render: (o) => formatRand(o.money.vendorAmount) },
  ];

  return (
    <PortalPage title="Incoming orders" description="Process the parcels you ship yourself. Martify warehouse parcels are shown for your records.">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md">
        <Tabs value={view} onChange={(v) => { setView(v); setPage(1); }} tabs={VIEWS} />
        <Field className="lg:w-72" label="Search" placeholder="Parcel or tracking number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} icon="search" />
      </div>
      <ServerTable columns={columns} query={query} onPage={setPage} onRowClick={(o) => navigate(`/vendor/orders/${o.id}`)} empty={view === 'to_process' ? 'Nothing to process' : 'No orders here'} emptyText={view === 'to_process' ? 'New paid orders will appear here.' : 'Try another tab or search.'} />
    </PortalPage>
  );
}
