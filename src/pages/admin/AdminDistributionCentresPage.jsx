import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import { getDistributionCentres } from '../../services/adminApi';

/** Distribution centres (Stitch "Admin Distribution Centres"). One DC for the Gauteng pilot. */
export default function AdminDistributionCentresPage() {
  usePageTitle('Distribution Centres');
  const { data, loading } = useAsync(() => getDistributionCentres(), []);
  const columns = [
    { key: 'name', header: 'DC', render: (d) => <div><p className="text-on-surface">{d.name}</p><p className="font-label text-label text-logo-slate tabular-nums">{d.id} · {d.city}</p></div> },
    { key: 'region', header: 'Region' },
    { key: 'manager', header: 'Manager', render: (d) => d.manager ?? '—' },
    { key: 'parcelsToday', header: 'Parcels today', align: 'right' },
    { key: 'awaitingSort', header: 'Awaiting sort', align: 'right' },
    { key: 'returnsToInspect', header: 'Returns to inspect', align: 'right' },
    { key: 'onTime', header: 'On-time dispatch', align: 'right', render: (d) => (d.onTime === null ? '—' : `${Math.round(d.onTime * 100)}%`) },
    { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} size="sm" /> },
  ];
  return (
    <PortalPage title="Distribution centres" description="DCs sort parcels for Retail Points and home delivery, and inspect returns.">
      <DataTable columns={columns} rows={data ?? []} loading={loading} minWidth={860} />
    </PortalPage>
  );
}
