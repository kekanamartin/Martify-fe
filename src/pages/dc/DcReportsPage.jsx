import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Field from '../../components/ui/Field';
import { dc } from '../../services/logisticsApi';

const nice = (v) => (v === null || v === undefined ? '–' : typeof v === 'number' ? v.toLocaleString('en-ZA') : String(v));

/** Simple performance figures for this centre. */
export default function DcReportsPage() {
  usePageTitle('Performance');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const query = useAsync(() => dc.performance({ ...(from && { from }), ...(to && { to }) }), [from, to]);
  return (
    <PortalPage title="Performance" description="How many parcels the centre handled, and how fast.">
      <div className="flex flex-wrap gap-md"><Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      <AsyncState query={query}>
        {(p) => (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard index={0} icon="move_to_inbox" label="Parcels received" value={nice(p.received)} />
            <StatCard index={1} icon="sort" label="Parcels sorted" value={nice(p.sorted)} />
            <StatCard index={2} icon="outbox" label="Parcels sent on" value={nice(p.dispatched)} />
            <StatCard index={3} icon="inventory" label="At the centre now" value={nice(p.inStock)} />
            <StatCard index={4} icon="timer" label="Average hours at centre" value={nice(p.averageHoursAtDc)} />
            <StatCard index={5} icon="report" label="Differences, all" value={nice(p.discrepancies.total)} />
            <StatCard index={6} icon="error" label="Differences, open" value={nice(p.discrepancies.open)} />
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
