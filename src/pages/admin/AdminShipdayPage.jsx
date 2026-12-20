import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Field from '../../components/ui/Field';
import Section from '../../components/ops/Section';
import { adminLogistics } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Admin › Shipday: how the courier connection is set up and a log of events received from it. */
export default function AdminShipdayPage() {
  usePageTitle('Shipday');
  const overview = useAsync(() => adminLogistics.overview(), []);
  const [outcome, setOutcome] = useState('');
  const { query, setPage } = usePaged(adminLogistics.webhookEvents, outcome ? { outcome } : {}, 25);
  return (
    <PortalPage title="Shipday" description="The courier connection and the events it sent us.">
      <AsyncState query={overview}>
        {({ shipday: s }) => (
          <Section title="Connection">
            <dl className="grid sm:grid-cols-4 gap-md font-body text-body-sm">
              <div><dt className="text-logo-slate">Mode</dt><dd><Badge tone={s.mode === 'live' ? 'success' : 'info'}>{s.mode === 'live' ? 'Live' : 'Test (mock)'}</Badge></dd></div>
              <div><dt className="text-logo-slate">Provider</dt><dd>{s.provider}</dd></div>
              <div><dt className="text-logo-slate">Webhook secret</dt><dd>{s.webhookConfigured ? 'Set' : 'Not set: events are refused'}</dd></div>
              <div><dt className="text-logo-slate">Test courier buttons</dt><dd>{s.simulator ? 'On: see Shipments' : 'Off'}</dd></div>
            </dl>
            {s.mode !== 'live' && <p className="font-body text-body-sm text-logo-slate">Test mode: no real courier is booked. Developers switch to live by setting the Shipday keys on the server.</p>}
          </Section>
        )}
      </AsyncState>
      <Section title="Events received">
        <Field as="select" label="Show" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="max-w-xs">
          <option value="">All events</option><option value="applied">Applied</option><option value="ignored">Ignored</option><option value="duplicate">Duplicates</option><option value="unknown_order">Unknown order</option>
        </Field>
        <ServerTable query={query} onPage={setPage} empty="No events yet" emptyText="Events appear here when the courier reports progress." emptyIcon="webhook"
          columns={[
            { key: 'at', header: 'Received', render: (e) => formatDateTime(e.at) },
            { key: 'event', header: 'Event' },
            { key: 'providerOrderId', header: 'Courier order', render: (e) => e.providerOrderId ?? '–' },
            { key: 'outcome', header: 'Result', render: (e) => <Badge tone={e.outcome === 'applied' ? 'success' : e.outcome === 'duplicate' ? 'muted' : 'danger'} size="sm">{e.outcome}</Badge> },
            { key: 'detail', header: 'Detail', render: (e) => e.detail ?? '–' },
          ]} />
      </Section>
    </PortalPage>
  );
}
