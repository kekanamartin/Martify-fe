import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import { rp } from '../../services/logisticsApi';

/** Retail Point desk overview. */
export default function RetailDashboardPage() {
  usePageTitle('Retail Point Dashboard');
  const query = useAsync(() => rp.me(), []);
  return (
    <AsyncState query={query}>
      {({ retailPoints, queues: q }) => (
        <PortalPage title={retailPoints.map((r) => r.name).join(' · ') || 'Retail Point'} description={retailPoints.map((r) => r.city).filter(Boolean).join(' · ')}
          actions={<><Button variant="secondary" icon="move_to_inbox" to="/retail-point/incoming">Receive parcels</Button><Button size="lg" icon="how_to_reg" to="/retail-point/collection">Customer collection</Button></>}>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-md">
            <StatCard index={0} icon="local_shipping" label="On their way" value={q.expected} to="/retail-point/incoming" />
            <StatCard index={1} icon="move_to_inbox" label="Received, not on the shelf" value={q.received} to="/retail-point/incoming" />
            <StatCard index={2} icon="inventory" label="Ready for collection" value={q.ready} to="/retail-point/ready" />
            <StatCard index={3} icon="schedule" label="Over the holding time" value={q.overdue} to="/retail-point/outgoing" />
            <StatCard index={4} icon="assignment_return" label="Returns to be dropped off" value={q.returnDropOffsExpected} to="/retail-point/returns" />
            <StatCard index={5} icon="report" label="Open differences" value={q.openDiscrepancies} to="/retail-point/incoming" />
          </div>
        </PortalPage>
      )}
    </AsyncState>
  );
}
