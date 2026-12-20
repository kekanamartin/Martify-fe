import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import OpsList from '../../components/ops/OpsList';
import { fetchAll, wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { label } from '../../components/ops/status';
import { formatDateTime } from '../../utils/format';

const LOW = 5;

/** The movement history of one product: who changed the stock, when, why, and the numbers before and after. */
export function MovementsModal({ item, onClose }) {
  const query = useAsync(() => (item ? wh.movements({ productId: item.productId, pageSize: 50 }) : Promise.resolve(null)), [item?.productId]);
  const rows = item && query.data ? query.data.items : null;
  return (
    <Modal open={Boolean(item)} onClose={onClose} title={item ? `Stock movements: ${item.name}` : 'Stock movements'} size="lg">
      {item && (
        <OpsList query={{ ...query, data: query.data && { items: rows } }} empty="No movements yet" emptyIcon="history"
          columns={[
            { key: 'at', header: 'When', render: (m) => formatDateTime(m.at) },
            { key: 'by', header: 'Who', render: (m) => m.by },
            { key: 'type', header: 'What', render: (m) => <span>{label(m.type.replace(/_/g, ' '))}{m.bucket === 'DAMAGED' ? ' (damaged)' : ''}</span> },
            { key: 'quantity', header: 'Units', align: 'right', render: (m) => (m.quantity > 0 ? `+${m.quantity}` : m.quantity) },
            { key: 'ba', header: 'Before → after', align: 'right', render: (m) => `${m.before} → ${m.after}` },
            { key: 'reason', header: 'Why', render: (m) => [m.reason, m.reference, m.note].filter(Boolean).join(' · ') || '–' },
          ]} />
      )}
    </Modal>
  );
}

/** Stock in the warehouse: search, filter by bin and status, movement history and barcode labels. */
export default function WarehouseInventoryPage() {
  usePageTitle('Stock');
  const { user } = useAuth();
  const query = useAsync(() => fetchAll(wh.stock), []);
  const [bin, setBin] = useState('');
  const [movements, setMovements] = useState(null);
  const [run, busy] = useAction();
  const canLabel = can(user, ['warehouse.manage', 'warehouse.inbound']);

  return (
    <PortalPage title="Stock & movements" description="Units on hand, reserved for orders, damaged and on their way from another warehouse."
      actions={can(user, ['warehouse.manage']) && <Button to="/warehouse/adjustments" icon="tune" variant="secondary">Adjust stock</Button>}>
      <AsyncState query={query} rows={4}>
        {(data) => {
          const bins = [...new Set(data.items.flatMap((r) => r.bins.map((b) => b.code).filter(Boolean)))].sort();
          const rows = data.items.filter((r) => !bin || r.bins.some((b) => b.code === bin));
          return (
            <DataTable
              rows={rows} rowKey={(r) => `${r.warehouseId}-${r.item.productId}-${r.item.variantId}`}
              searchText={(r) => `${r.item.name} ${r.item.option ?? ''} ${r.item.sku} ${r.item.martifyCode ?? ''} ${r.item.barcode ?? ''}`} searchPlaceholder="Search name, SKU or barcode"
              filters={[
                { value: 'all', label: 'All' },
                { value: 'low', label: 'Low', test: (r) => r.available > 0 && r.available <= LOW },
                { value: 'out', label: 'Out', test: (r) => r.available === 0 },
                { value: 'damaged', label: 'Damaged', test: (r) => r.damaged > 0 },
                { value: 'transit', label: 'In transit', test: (r) => r.incoming > 0 || r.outgoing > 0 },
              ]}
              toolbar={bins.length > 0 && (
                <select aria-label="Filter by bin" value={bin} onChange={(e) => setBin(e.target.value)} className="rounded-full border border-border bg-surface px-md py-sm font-body text-body-sm">
                  <option value="">All bins</option>
                  {bins.map((b) => <option key={b}>{b}</option>)}
                </select>
              )}
              empty="No stock in this warehouse yet"
              columns={[
                { key: 'name', header: 'Product', sort: (r) => r.item.name, render: (r) => <span><span className="font-medium text-on-surface">{r.item.name}</span>{r.item.option && <span className="text-logo-slate"> · {r.item.option}</span>}<span className="block font-label text-label text-logo-slate">{r.item.sku} · {r.item.martifyCode ?? '–'}</span></span> },
                { key: 'warehouse', header: 'Warehouse' },
                { key: 'bins', header: 'Bins', sort: false, render: (r) => r.bins.map((b) => `${b.code ?? 'No bin'} (${b.onHand})`).join(', ') },
                { key: 'onHand', header: 'On hand', align: 'right' },
                { key: 'reserved', header: 'Reserved', align: 'right' },
                { key: 'available', header: 'Available', align: 'right', render: (r) => <span className={r.available === 0 ? 'text-error font-medium' : r.available <= LOW ? 'text-tertiary font-medium' : ''}>{r.available}</span> },
                { key: 'damaged', header: 'Damaged', align: 'right' },
                { key: 'transit', header: 'In transit', align: 'right', sort: false, render: (r) => (r.incoming ? <Badge tone="info" size="sm">+{r.incoming} coming</Badge> : r.outgoing ? <Badge tone="outline" size="sm">{r.outgoing} leaving</Badge> : '–') },
                { key: 'act', header: '', sort: false, render: (r) => (
                  <span className="flex gap-xs justify-end">
                    <Button size="sm" variant="secondary" icon="history" onClick={() => setMovements(r.item)}>History</Button>
                    {canLabel && <Button size="sm" variant="secondary" icon="print" loading={busy === r.item.productId + r.item.variantId} onClick={() => run(r.item.productId + r.item.variantId, () => wh.labels({ productId: r.item.productId, variantId: r.item.variantId, copies: 24 }), 'A sheet of labels was downloaded.')}>Labels</Button>}
                  </span>
                ) },
              ]}
              minWidth={980} pageSize={15}
            />
          );
        }}
      </AsyncState>
      <MovementsModal item={movements} onClose={() => setMovements(null)} />
    </PortalPage>
  );
}
