import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { arriveLinehaul, closeLinehaul, getLinehauls } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

/**
 * Incoming shipments (Stitch "Incoming Linehaul Shipments"): loads from the warehouse,
 * vendor collections booked on Shipday, and returns from Retail Points.
 */
export default function DcIncomingPage() {
  usePageTitle('Incoming Shipments');
  const { data, reload } = useAsync(() => getLinehauls(), []);
  const [run, busy] = useAction();
  const [closing, setClosing] = useState(null);
  const columns = [
    { key: 'id', header: 'Load', render: (l) => <span className="tabular-nums text-on-surface">{l.id}</span> },
    { key: 'origin', header: 'From', render: (l) => <div><p>{l.origin}</p><p className="font-label text-label text-logo-slate">{l.type}</p></div> },
    { key: 'bay', header: 'Bay', render: (l) => l.bay },
    { key: 'expected', header: 'Parcels', align: 'right', render: (l) => <span className="tabular-nums">{l.received}/{l.expected}</span> },
    { key: 'eta', header: 'ETA', render: (l) => <span className="tabular-nums">{formatDateTime(l.eta)}</span> },
    { key: 'status', header: 'Status', render: (l) => <StatusBadge status={l.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (l) => (
      l.status === 'On the way' ? <Button size="sm" variant="ghost" loading={busy === l.id} onClick={async () => { if (await run(l.id, () => arriveLinehaul(l.id), 'Marked as arrived.')) reload(); }}>Arrived</Button>
        : ['At bay', 'Receiving'].includes(l.status) ? <div className="flex gap-xs"><Button size="sm" to="/dc/scanning">Scan in</Button><Button size="sm" variant="ghost" onClick={() => setClosing(l)}>Close</Button></div> : null
    ) },
  ];
  return (
    <PortalPage title="Incoming shipments" description="Scan every parcel in. When you close a load, any parcel on its manifest that wasn't scanned is reported missing.">
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={860} searchText={(l) => `${l.id} ${l.origin}`} searchPlaceholder="Load or origin"
        filters={[{ value: 'open', label: 'Open', test: (l) => !['Received', 'Closed'].includes(l.status) }, { value: 'all', label: 'All' }]} />
      <Modal open={Boolean(closing)} onClose={() => setClosing(null)} title={`Close ${closing?.id ?? ''}?`} size="sm">
        {closing && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm">{closing.received} of {closing.expected} parcels scanned. {closing.expected - closing.received > 0 ? `${closing.expected - closing.received} will be reported as missing.` : 'Everything is accounted for.'}</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setClosing(null)}>Keep scanning</Button><Button variant="danger" loading={busy === 'close'} onClick={async () => { if (await run('close', () => closeLinehaul(closing.id), (r) => (r.missing ? `${r.missing} missing parcel reported.` : 'Load closed.'))) { setClosing(null); reload(); } }}>Close load</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
