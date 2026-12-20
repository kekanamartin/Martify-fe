import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import { dc } from '../../services/logisticsApi';

/** Distribution centre overview: what is on its way, on the floor, loaded and in doubt. */
export default function DcDashboardPage() {
  usePageTitle('DC Dashboard');
  const query = useAsync(() => dc.me(), []);
  return (
    <AsyncState query={query}>
      {({ dcs, queues: q }) => (
        <PortalPage title={dcs.length ? dcs.map((d) => d.name).join(' · ') : 'Distribution centre'} description={dcs.map((d) => `${d.city}, ${d.province}`).join(' · ')}
          actions={<Button icon="qr_code_scanner" size="lg" to="/dc/incoming">Scan parcels in</Button>}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard index={0} icon="local_shipping" label="On their way to us" value={q.incoming} to="/dc/incoming" />
            <StatCard index={1} icon="call_split" label="At the centre" value={q.atDc} to="/dc/scanning" />
            <StatCard index={2} icon="list_alt" label="Open manifests" value={q.openManifests} to="/dc/manifests" />
            <StatCard index={3} icon="report" label="Open differences" value={q.openDiscrepancies} to="/dc/discrepancies" />
          </div>
        </PortalPage>
      )}
    </AsyncState>
  );
}
