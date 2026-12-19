import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getRpDashboard } from '../../services/opsApi';
import { formatDateTime, formatRand } from '../../utils/format';

/** Retail Point desk overview (Stitch "Retail Point Dashboard"). Rosebank is a pilot test location. */
export default function RetailDashboardPage() {
  usePageTitle('Retail Point Dashboard');
  const { data } = useAsync(() => getRpDashboard(), []);
  const s = data?.stats;
  return (
    <PortalPage title={data ? `${data.branch.name} (${data.branch.id})` : 'Retail Point'} description={data && `${data.branch.address} · ${data.branch.hours}`}
      actions={<><Button variant="secondary" icon="move_to_inbox" to="/retail-point/incoming">Check in parcels</Button><Button size="lg" icon="how_to_reg" to="/retail-point/collection">Customer collection</Button></>}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-md">
            <StatCard index={0} icon="local_shipping" label="On the way from DC" value={s.onTheWay} to="/retail-point/incoming" />
            <StatCard index={1} icon="shelves" label="Waiting for customers" value={s.ready} hint={`${s.shelf.used} of ${s.shelf.limit} shelf spaces used`} to="/retail-point/ready" />
            <StatCard index={2} icon="timer" label="Holds ending soon" value={s.expiring} hint="Day 6 or later of 7" to="/retail-point/ready" />
            <StatCard index={3} icon="outbox" label="Waiting for DC driver" value={s.outgoing} to="/retail-point/outgoing" />
            <StatCard index={4} icon="how_to_reg" label="Collected today" value={s.collectedToday} to="/retail-point/transactions" />
            <StatCard index={5} icon="payments" label="Earned today" value={formatRand(s.earnedToday)} hint="R10 per collection or return" to="/retail-point/wallet" />
          </div>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Recent desk activity</h2>
            <ul className="divide-y divide-border">
              {data.activity.map((t) => <li key={t.id} className="flex flex-wrap justify-between gap-sm px-lg py-sm font-body text-body-sm"><span><span className="text-on-surface">{t.type}</span> · <span className="tabular-nums">{t.ref}</span></span><span className="text-logo-slate tabular-nums">{t.staff} · {formatDateTime(t.at)}</span></li>)}
            </ul>
          </section>
        </>
      )}
    </PortalPage>
  );
}
