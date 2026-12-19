import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { dispatchDcManifest, getDcManifests } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

/** Dispatch manifests (Stitch "DC Dispatch Manifests"): the assigned driver signs for the sealed van before it leaves. */
export default function DcManifestsPage() {
  usePageTitle('Dispatch Manifests');
  const { data, reload } = useAsync(() => getDcManifests(), []);
  const [run, busy] = useAction();
  const [sign, setSign] = useState(null);
  const driver = (id) => data?.drivers.find((d) => d.id === id)?.name ?? '—';
  const columns = [
    { key: 'id', header: 'Manifest', render: (m) => <div><p className="tabular-nums text-on-surface">{m.id}</p><p className="font-label text-label text-logo-slate">{m.routeId} · {m.sealNo}</p></div> },
    { key: 'driverId', header: 'Driver', sort: (m) => driver(m.driverId), render: (m) => driver(m.driverId) },
    { key: 'parcels', header: 'Parcels', align: 'right', render: (m) => <span className="tabular-nums">{m.parcels}</span> },
    { key: 'dispatchedAt', header: 'Left', render: (m) => <span className="tabular-nums">{m.dispatchedAt ? formatDateTime(m.dispatchedAt) : '—'}</span> },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (m) => <div className="flex gap-xs">
      {m.status === 'Sealed' && <Button size="sm" onClick={() => setSign({ ...m, name: '' })}>Driver sign-off</Button>}
      <Button size="sm" variant="ghost" icon="print" onClick={() => window.print()}>Print</Button>
    </div> },
  ];
  return (
    <PortalPage title="Dispatch manifests" description="A manifest lists every parcel on one van. Parcels on it get an “Out for delivery” or “Dispatched to Retail Point” update when it leaves.">
      <DataTable columns={columns} rows={data?.manifests ?? []} loading={!data} minWidth={820} searchText={(m) => `${m.id} ${driver(m.driverId)} ${m.sealNo}`} searchPlaceholder="Manifest, driver or seal" />
      <Modal open={Boolean(sign)} onClose={() => setSign(null)} title="Driver sign-off" size="sm">
        {sign && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('sign', () => dispatchDcManifest(sign.id, sign.name), 'Signed off. The van has left.')) { setSign(null); reload(); } }}>
            <p className="font-body text-body-sm">{sign.parcels} parcels under seal {sign.sealNo}. Hand the device to {driver(sign.driverId)} to confirm.</p>
            <Field label="Driver's full name" value={sign.name} onChange={(e) => setSign({ ...sign, name: e.target.value })} autoFocus />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setSign(null)}>Cancel</Button><Button type="submit" loading={busy === 'sign'}>Sign & dispatch</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
