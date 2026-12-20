import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Section from '../../components/ops/Section';
import DcPerformance from '../../components/ops/DcPerformanceTable';
import { adminLogistics } from '../../services/logisticsApi';

/** Admin › Distribution centres: list, staff, switch on or off, and performance of all centres. */
export default function AdminDistributionCentresPage() {
  usePageTitle('Distribution Centres');
  const query = useAsync(() => adminLogistics.dcs(), []);
  const [run, busy] = useAction();
  const [from, setFrom] = useState('');
  return (
    <PortalPage title="Distribution centres" description="Centres sort parcels for Retail Points and check every manifest.">
      <AsyncState query={query}>
        {({ items }) => (items.length === 0 ? <EmptyState icon="hub" title="No distribution centres yet">Distribution centres are created by the Martify team.</EmptyState> : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {items.map((d) => (
              <li key={d.id} className="bg-surface border border-border rounded-md p-lg space-y-md">
                <div className="flex items-start justify-between gap-sm">
                  <div><p className="font-label text-label text-logo-slate tabular-nums">{d.code}</p><h2 className="font-title text-title-md">{d.name}</h2><p className="font-body text-body-sm text-logo-slate">{d.city}, {d.province}{d.warehouse ? ` · next to ${d.warehouse.name}` : ''}</p></div>
                  <Badge tone={d.active ? 'success' : 'outline'} size="sm">{d.active ? 'Active' : 'Switched off'}</Badge>
                </div>
                <p className="font-body text-body-sm text-logo-slate">{d.staff.length ? d.staff.map((s) => `${s.name} (${s.position})`).join(', ') : 'No staff assigned. Add staff under Staff & Permissions.'}</p>
                <Button size="sm" variant={d.active ? 'secondary' : 'primary'} loading={busy === d.id} onClick={async () => { if (await run(d.id, () => adminLogistics.setDcActive(d.id, !d.active), d.active ? 'Centre switched off.' : 'Centre switched on.')) query.reload(); }}>{d.active ? 'Switch off' : 'Switch on'}</Button>
              </li>
            ))}
          </ul>
        ))}
      </AsyncState>
      <Section title="Performance"><DcPerformance from={from} onFrom={setFrom} /></Section>
    </PortalPage>
  );
}
