import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatCard from '../../components/portal/StatCard';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import { getInventory, vendorName } from '../../services/adminApi';
import { WAREHOUSE_FEES } from '../../data/mockVendorPortal';

/** Global inventory (Stitch "Global Inventory Ledger"): warehouse stock, vendor-held stock and storage age. */
export default function AdminInventoryPage() {
  usePageTitle('Inventory');
  const { data, loading } = useAsync(() => getInventory(), []);
  const rows = data ?? [];
  const aged = rows.filter((r) => r.ageDays > WAREHOUSE_FEES.freeStorageDays);

  const columns = [
    { key: 'name', header: 'Product', render: (r) => <div><p className="text-on-surface max-w-[260px] truncate">{r.name}</p><p className="font-label text-label text-logo-slate tabular-nums">{r.sku}</p></div> },
    { key: 'vendor', header: 'Vendor', sort: (r) => vendorName(r.vendorId), render: (r) => vendorName(r.vendorId) },
    { key: 'warehouse', header: 'Gauteng Warehouse', align: 'right' },
    { key: 'reserved', header: 'Reserved', align: 'right', render: (r) => <span className="text-logo-slate">{r.reserved}</span> },
    { key: 'damaged', header: 'Damaged', align: 'right', render: (r) => (r.damaged ? <span className="text-error">{r.damaged}</span> : 0) },
    { key: 'vendorHeld', header: 'Held by vendor', align: 'right' },
    { key: 'ageDays', header: 'Oldest stock', align: 'right', sort: (r) => r.ageDays ?? -1, render: (r) => (r.ageDays === null ? '—' : <span className="whitespace-nowrap">{r.ageDays} days {r.ageDays > WAREHOUSE_FEES.freeStorageDays && <Badge tone="outline" size="sm">Storage fee</Badge>}</span>) },
  ];

  return (
    <PortalPage title="Inventory" description={`Stock across the network. Storage is free for ${WAREHOUSE_FEES.freeStorageDays} days, then R${WAREHOUSE_FEES.storagePerItemWeek} per item per week.`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />) : (
          <>
            <StatCard index={0} icon="warehouse" label="In warehouse" value={rows.reduce((s, r) => s + r.warehouse, 0)} hint="units" />
            <StatCard index={1} icon="storefront" label="Held by vendors" value={rows.reduce((s, r) => s + r.vendorHeld, 0)} hint="units" />
            <StatCard index={2} icon="report" label="Damaged" value={rows.reduce((s, r) => s + r.damaged, 0)} hint="units to write off or return" />
            <StatCard index={3} icon="schedule" label="Over 35 days" value={aged.length} hint="products paying storage" />
          </>
        )}
      </div>
      <DataTable columns={columns} rows={rows} loading={loading} rowKey={(r) => r.sku} minWidth={880} searchText={(r) => `${r.name} ${r.sku} ${vendorName(r.vendorId)}`} searchPlaceholder="Product, SKU or vendor"
        filters={[{ value: 'all', label: 'All' }, { value: 'wh', label: 'In warehouse', test: (r) => r.warehouse > 0 }, { value: 'aged', label: 'Over 35 days', test: (r) => r.ageDays > WAREHOUSE_FEES.freeStorageDays }, { value: 'dmg', label: 'Damaged', test: (r) => r.damaged > 0 }]} />
    </PortalPage>
  );
}
