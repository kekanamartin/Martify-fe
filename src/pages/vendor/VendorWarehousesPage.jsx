import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { vendorIn } from '../../services/logisticsApi';

/** Martify warehouses a vendor can send stock to. */
export default function VendorWarehousesPage() {
  usePageTitle('Martify Warehouses');
  const query = useAsync(() => vendorIn.warehouses(), []);
  return (
    <PortalPage title="Martify warehouses" description="Send your stock to any of these warehouses." actions={<Button to="/vendor/inbound-shipments/new" icon="add">New shipment</Button>}>
      <AsyncState query={query}>
        {({ items: all }) => { const items = all.filter((w) => w.active); return (items.length === 0 ? <EmptyState icon="warehouse" title="No warehouses are open yet">Please check again soon.</EmptyState> : (
          <ul className="grid gap-md sm:grid-cols-2 xl:grid-cols-3">
            {items.map((w) => (
              <li key={w.uuid} className="bg-surface border border-border rounded-md p-lg space-y-xs">
                <p className="font-title text-body-medium flex items-center gap-sm"><Icon name="warehouse" className="text-primary" />{w.name}</p>
                <p className="font-body text-body-sm text-logo-slate">{[w.address, w.city, w.province].filter(Boolean).join(', ')}</p>
                <p className="font-label text-label text-logo-slate">Code {w.code}</p>
              </li>
            ))}
          </ul>
        )); }}
      </AsyncState>
    </PortalPage>
  );
}
