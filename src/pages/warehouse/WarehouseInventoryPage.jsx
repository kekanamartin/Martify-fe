import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { getBins } from '../../services/opsApi';
import { downloadCsv } from '../../utils/csv';
import { formatDate } from '../../utils/format';

const health = (b) => (b.available <= 0 ? ['Out of stock', 'danger'] : b.available <= b.lowAt ? ['Low', 'outline'] : ['OK', 'success']);

/** Bin & SKU inventory (Stitch "Bin & SKU Inventory"). Available = on hand − reserved − damaged. */
export default function WarehouseInventoryPage() {
  usePageTitle('Inventory');
  const { data } = useAsync(() => getBins(), []);
  const columns = [
    { key: 'name', header: 'Product', render: (b) => <div><p className="text-on-surface">{b.name}</p><p className="font-label text-label text-logo-slate tabular-nums">{b.sku} · {b.barcode}</p></div> },
    { key: 'bin', header: 'Shelf', render: (b) => <span className="tabular-nums">{b.bin}</span> },
    { key: 'onHand', header: 'On hand', align: 'right', render: (b) => <span className="tabular-nums">{b.onHand}</span> },
    { key: 'reserved', header: 'Reserved', align: 'right', render: (b) => <span className="tabular-nums">{b.reserved}</span> },
    { key: 'damaged', header: 'Damaged', align: 'right', render: (b) => <span className="tabular-nums">{b.damaged}</span> },
    { key: 'available', header: 'Available', align: 'right', render: (b) => <span className="tabular-nums text-on-surface">{b.available}</span> },
    { key: 'health', header: 'Stock', sort: (b) => b.available, render: (b) => { const [l, t] = health(b); return <Badge tone={t} size="sm">{l}</Badge>; } },
    { key: 'ageDays', header: 'Stored', align: 'right', render: (b) => <span className="tabular-nums" title={`Since ${formatDate(b.receivedAt)}`}>{b.ageDays} days{b.ageDays > 35 && <Badge tone="outline" size="sm" className="ml-xs">Fees</Badge>}</span> },
  ];
  return (
    <PortalPage title="Inventory" description="Storage is free for 35 days, then R2 per item per week is charged to the vendor."
      actions={<Button variant="secondary" icon="download" disabled={!data} onClick={() => downloadCsv('wh-gp-01-inventory.csv', [['Shelf', 'SKU', 'Product', 'On hand', 'Reserved', 'Damaged', 'Available', 'Days stored'], ...data.map((b) => [b.bin, b.sku, b.name, b.onHand, b.reserved, b.damaged, b.available, b.ageDays])])}>Export CSV</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={880} rowKey={(b) => b.bin} searchText={(b) => `${b.name} ${b.sku} ${b.bin} ${b.barcode}`} searchPlaceholder="Product, SKU, barcode or shelf"
        filters={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low or out', test: (b) => b.available <= b.lowAt }, { value: 'aged', label: 'Over 35 days', test: (b) => b.ageDays > 35 }]} />
    </PortalPage>
  );
}
