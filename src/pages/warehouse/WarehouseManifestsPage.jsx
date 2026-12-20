import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDateTime } from '../../utils/format';

/** Manifests leaving the warehouse for the distribution centre. An open manifest collects parcels; sealing closes it. */
export default function WarehouseManifestsPage() {
  usePageTitle('Manifests');
  const { user } = useAuth();
  const [status, setStatus] = useState('OPEN');
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const query = useAsync(() => wh.manifests({ status }), [status]);
  const seal = async () => {
    const ok = await run('seal', () => wh.sealManifest(open.id), 'Manifest sealed. The distribution centre will check the load against it.');
    if (ok) { setOpen(null); query.reload(); }
  };
  return (
    <PortalPage title="Manifests" description="Loads going from this warehouse to a distribution centre.">
      <Tabs value={status} onChange={setStatus} tabs={[{ value: 'OPEN', label: 'Open' }, { value: 'DISPATCHED', label: 'On the way' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'COMPLETED_WITH_DISCREPANCIES', label: 'With differences' }]} />
      <OpsList query={query} onRowClick={setOpen} empty="No manifests here" emptyText="A manifest opens when a Retail Point parcel is dispatched."
        columns={[
          { key: 'reference', header: 'Manifest', render: (m) => <span className="font-medium text-primary">{m.reference}</span> },
          { key: 'toDc', header: 'To', render: (m) => m.toDc?.name ?? '–' },
          { key: 'n', header: 'Parcels', align: 'right', render: (m) => m.parcels.length },
          { key: 'status', header: 'Status', render: (m) => <Pill code={m.status} /> },
          { key: 'at', header: 'Created', render: (m) => formatDateTime(m.createdAt) },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.reference ?? 'Manifest'} size="md">
        {open && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">To {open.toDc?.name ?? 'the distribution centre'} · {open.dispatchedAt ? `sealed ${formatDateTime(open.dispatchedAt)}` : 'not sealed yet'}</p>
            <ul className="divide-y divide-border">
              {open.parcels.map((p) => (
                <li key={p.trackingNumber} className="py-sm flex justify-between gap-md font-body text-body-sm">
                  <span className="font-medium">{p.trackingNumber}</span>
                  <span className="text-logo-slate">{p.received ? 'Checked in at the centre' : 'Not checked in yet'}</span>
                </li>
              ))}
            </ul>
            {open.status === 'OPEN' && can(user, ['warehouse.fulfil']) && (
              <Button size="lg" icon="lock" loading={busy === 'seal'} onClick={seal} disabled={!open.parcels.length}>Seal this manifest</Button>
            )}
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
