import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import { allocateOrders, getFulfilmentOrders } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

const OPEN = ['Awaiting allocation', 'Short stock'];

/** Stock allocation (Stitch "Stock Allocation & Wave Release"): reserve shelf stock for paid orders, oldest first. */
export default function WarehouseAllocationPage() {
  usePageTitle('Stock Allocation');
  const { data, reload } = useAsync(() => getFulfilmentOrders(), []);
  const [run, busy] = useAction();
  const [picked, setPicked] = useState([]);
  const openIds = (data ?? []).filter((o) => OPEN.includes(o.status)).map((o) => o.id);

  const allocate = async (ids) => {
    const res = await run('alloc', () => allocateOrders(ids), (r) => (r.short ? `${r.allocated} allocated. ${r.short} short of stock; check inventory.` : `${r.allocated} orders released for picking.`));
    if (res) { setPicked([]); reload(); }
  };

  const columns = [
    { key: 'sel', header: <span className="sr-only">Select</span>, sort: false, render: (o) => OPEN.includes(o.status) && <span onClick={(e) => e.stopPropagation()}><Checkbox label={<span className="sr-only">Select {o.id}</span>} checked={picked.includes(o.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, o.id] : picked.filter((x) => x !== o.id))} /></span> },
    { key: 'id', header: 'Sub-order', render: (o) => <span className="tabular-nums text-on-surface">{o.id}</span> },
    { key: 'name', header: 'Product', render: (o) => <div><p>{o.name}</p><p className="font-label text-label text-logo-slate">{o.sku}</p></div> },
    { key: 'qty', header: 'Units', align: 'right', render: (o) => <span className="tabular-nums">{o.qty}</span> },
    { key: 'channel', header: 'Goes to', render: (o) => <div><p>{o.channel}</p><p className="font-label text-label text-logo-slate">{o.destination}</p></div> },
    { key: 'placedAt', header: 'Paid', render: (o) => <span className="tabular-nums">{formatDateTime(o.placedAt)}</span> },
    { key: 'status', header: 'Status', render: (o) => <div><StatusBadge status={o.status} size="sm" />{o.bin && <p className="font-label text-label text-logo-slate mt-xs">{o.bin} → {o.tote}</p>}</div> },
  ];

  return (
    <PortalPage title="Stock allocation" description="Allocation reserves stock on the shelf so it can't be sold twice, then sends the order to picking."
      actions={<><Button variant="secondary" disabled={!picked.length} loading={busy === 'alloc' && picked.length > 0} onClick={() => allocate(picked)}>Allocate selected ({picked.length})</Button><Button icon="bolt" disabled={!openIds.length} loading={busy === 'alloc' && !picked.length} onClick={() => allocate(openIds)}>Allocate all ({openIds.length})</Button></>}>
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={860} searchText={(o) => `${o.id} ${o.name} ${o.sku}`} searchPlaceholder="Order or product"
        filters={[{ value: 'open', label: 'To allocate', test: (o) => OPEN.includes(o.status) }, { value: 'picking', label: 'Released', test: (o) => !OPEN.includes(o.status) }, { value: 'all', label: 'All' }]} />
    </PortalPage>
  );
}
