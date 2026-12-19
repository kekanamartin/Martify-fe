import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import ColumnChart from '../../components/portal/ColumnChart';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getWarehouseReport } from '../../services/opsApi';
import { downloadCsv } from '../../utils/csv';

/** Warehouse reports (Stitch "Warehouse Throughput & KPI Reports"). */
export default function WarehouseReportsPage() {
  usePageTitle('Warehouse Reports');
  const { data } = useAsync(() => getWarehouseReport(), []);
  const k = data?.kpis;
  const exports = data && [
    ['Parcels shipped (14 days)', 'wh-shipped-14d.csv', [["Day", "Parcels"], ...data.shipped.map((d) => [d.detail, d.value])]],
    ['Stock by shelf', 'wh-stock.csv', [['Shelf', 'SKU', 'On hand', 'Available', 'Days stored'], ...data.bins.map((b) => [b.bin, b.sku, b.onHand, b.available, b.ageDays])]],
    ['Storage fees due (over 35 days)', 'wh-storage-fees.csv', [['Shelf', 'SKU', 'Vendor', 'Units', 'Days stored', 'Weeks charged', 'Fee (R)'], ...data.bins.filter((b) => b.ageDays > 35).map((b) => { const weeks = Math.ceil((b.ageDays - 35) / 7); return [b.bin, b.sku, b.vendorId, b.onHand, b.ageDays, weeks, weeks * b.onHand * 2]; })]],
  ];
  return (
    <PortalPage title="Reports" description="Gauteng Warehouse · figures from live scans">
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-md">
            <StatCard index={0} icon="package_2" label="Packed today" value={k.packedToday} />
            <StatCard index={1} icon="inventory_2" label="Units on hand" value={k.unitsOnHand.toLocaleString('en-ZA')} />
            <StatCard index={2} icon="broken_image" label="Damaged on arrival" value={`${(k.receivingDamage * 100).toFixed(1)}%`} hint="of units expected from vendors" />
            <StatCard index={3} icon="remove_shopping_cart" label="Units short from vendors" value={k.shortUnits} />
            <StatCard index={4} icon="tune" label="Stock adjustments" value={k.adjustments} />
            <StatCard index={5} icon="schedule" label="Shelves paying storage" value={k.agedLines} hint="stored over 35 days" />
          </div>
          <section className="bg-surface border border-border rounded-md p-lg space-y-md"><h2 className="font-title text-title-md">Parcels shipped per day (last 14 days)</h2><ColumnChart title="Parcels shipped per day" data={data.shipped} format={(v) => `${v} parcels`} /></section>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Downloads</h2>
            <ul className="divide-y divide-border">
              {exports.map(([label, file, rows]) => <li key={file} className="flex items-center justify-between gap-md px-lg py-md"><span className="font-body text-body-sm">{label}</span><Button size="sm" variant="secondary" icon="download" onClick={() => downloadCsv(file, rows)}>CSV</Button></li>)}
            </ul>
          </section>
        </>
      )}
    </PortalPage>
  );
}
