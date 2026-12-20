import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { dc } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Missing, extra and damaged parcels found at this centre. Each one stays open until someone says how it was resolved. */
export default function DcDiscrepanciesPage() {
  usePageTitle('Discrepancies');
  const [tab, setTab] = useState('false');
  const query = useAsync(() => dc.discrepancies({ resolved: tab }), [tab]);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [run, busy] = useAction();
  const resolve = async () => {
    if (note.trim().length < 2) { setErr('Say how it was resolved.'); return; }
    const ok = await run('r', () => dc.resolve(open.id, note.trim()), 'Marked as resolved.');
    if (ok) { setOpen(null); setNote(''); setErr(''); query.reload(); }
  };
  return (
    <PortalPage title="Discrepancies" description="Parcels that are missing, extra or damaged.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'false', label: 'Open' }, { value: 'true', label: 'Resolved' }]} />
      <OpsList query={query} empty={tab === 'false' ? 'Nothing to resolve' : 'Nothing resolved yet'} emptyText="Differences found when a manifest is checked appear here." emptyIcon="task_alt"
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (d) => d.trackingNumber ?? '–' },
          { key: 'kind', header: 'Kind', render: (d) => <Pill code={d.kind} /> },
          { key: 'note', header: 'Note', render: (d) => d.note ?? '–' },
          { key: 'createdAt', header: 'Found', render: (d) => formatDateTime(d.createdAt) },
          { key: 'act', header: '', render: (d) => (d.resolved ? <span className="text-logo-slate">{d.resolutionNote}</span> : <Button size="sm" onClick={() => { setOpen(d); setErr(''); }}>Resolve</Button>) },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Resolve this difference" size="sm">
        {open && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">{open.trackingNumber} · {open.kind.toLowerCase()}</p>
            <Field as="textarea" label="How was it resolved?" value={note} onChange={(e) => setNote(e.target.value)} error={err} maxLength={300} inputClassName="min-h-[100px]" />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setOpen(null)}>Cancel</Button><Button loading={busy === 'r'} onClick={resolve}>Mark resolved</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
