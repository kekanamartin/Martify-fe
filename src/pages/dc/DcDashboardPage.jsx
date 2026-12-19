import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AlertList from '../../components/ops/AlertList';
import ChuteGrid from '../../components/ops/ChuteGrid';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getDcDashboard } from '../../services/opsApi';

/** DC overview (Stitch "DC Dashboard"): the Gauteng pilot's single distribution centre. */
export default function DcDashboardPage() {
  usePageTitle('DC Dashboard');
  const { data } = useAsync(() => getDcDashboard(), []);
  const s = data?.stats;
  return (
    <PortalPage title={data ? `${data.dc.name} (${data.dc.id})` : 'Distribution centre'} description={data && `${data.dc.city} · manager ${data.dc.manager}`}
      actions={<><Button variant="secondary" icon="map" to="/dc/route-allocation">Plan routes</Button><Button icon="qr_code_scanner" to="/dc/scanning">Scan & sort</Button></>}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard index={0} icon="local_shipping" label="Inbound loads" value={s.inbound} hint={`${s.expected} parcels expected`} to="/dc/incoming" />
            <StatCard index={1} icon="call_split" label="Waiting to sort" value={s.toSort} to="/dc/scanning" />
            <StatCard index={2} icon="inventory_2" label="Sorted, not loaded" value={s.sorted} to="/dc/shipment-allocation" />
            <StatCard index={3} icon="report" label="Open discrepancies" value={s.discrepancies} hint={`${s.returns} returns to inspect`} to="/dc/discrepancies" />
          </div>
          <section className="bg-surface border border-border rounded-md p-lg space-y-md">
            <h2 className="font-title text-title-md">Chutes</h2>
            <ChuteGrid chutes={data.chutes} />
          </section>
          <AlertList alerts={data.alerts} />
        </>
      )}
    </PortalPage>
  );
}
