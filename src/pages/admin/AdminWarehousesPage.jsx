import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import Skeleton from '../../components/ui/Skeleton';
import { getWarehouses } from '../../services/adminLive';

/**
 * Warehouses (Stitch "Admin Warehouses"): the nine provincial warehouses, each with a
 * unique warehouse ID. Managers are assigned under Staff & Permissions. Receiving,
 * transfers and picking arrive in Module 3.
 */
export default function AdminWarehousesPage() {
  usePageTitle('Warehouses');
  const { data, loading, error } = useAsync(() => getWarehouses(), []);

  return (
    <PortalPage title="Warehouses" description="Nine provincial warehouses. Addresses are test placeholders until Martify confirms the locations.">
      {error && <p className="font-body text-body text-error">{error.message}</p>}
      {loading ? <Skeleton className="h-64" /> : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {(data ?? []).map((w, i) => (
            <li key={w.id} className="stagger-item bg-surface border border-border rounded-md p-lg space-y-md" style={{ '--i': i }}>
              <div className="flex items-start justify-between gap-sm">
                <div>
                  <p className="font-label text-label text-logo-slate tabular-nums">{w.code}</p>
                  <h2 className="font-title text-title-md text-on-surface">{w.name}</h2>
                  <p className="font-body text-body-sm text-logo-slate">{w.city}, {w.province}</p>
                </div>
                <StatusBadge status={w.active ? 'Active' : 'Planned'} size="sm" />
              </div>
              <DetailList items={[
                ['Manager', w.managers.length ? w.managers.map((m) => m.name).join(', ') : 'Not assigned'],
                ['Storage locations', w.storageLocations],
                ['Stock lines', w.stockLines],
              ]} />
            </li>
          ))}
        </ul>
      )}
    </PortalPage>
  );
}
