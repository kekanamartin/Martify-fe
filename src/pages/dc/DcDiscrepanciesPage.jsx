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
import { getDiscrepancies, logDiscrepancy, updateDiscrepancy } from '../../services/opsApi';
import { DISCREPANCY_TYPES } from '../../data/mockOps';
import { formatDateTime } from '../../utils/format';

/** Parcel discrepancy reports (Stitch "Parcel Discrepancy Reports"). Missing-parcel reports are also raised automatically when a load is closed. */
export default function DcDiscrepanciesPage() {
  usePageTitle('Discrepancy Reports');
  const { data, reload } = useAsync(() => getDiscrepancies(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [open, setOpen] = useState(null);
  const columns = [
    { key: 'id', header: 'Report', render: (d) => <div><p className="tabular-nums text-on-surface">{d.id}</p><p className="font-label text-label text-logo-slate tabular-nums">{formatDateTime(d.at)}</p></div> },
    { key: 'parcel', header: 'Parcel', render: (d) => <div><p className="tabular-nums">{d.parcel}</p><p className="font-label text-label text-logo-slate">{d.manifest}</p></div> },
    { key: 'type', header: 'Problem', render: (d) => d.type },
    { key: 'severity', header: 'Priority', render: (d) => <StatusBadge status={d.severity} size="sm" /> },
    { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} size="sm" /> },
  ];
  return (
    <PortalPage title="Discrepancy reports" actions={<Button icon="add" onClick={() => setForm({ parcel: '', manifest: '', type: DISCREPANCY_TYPES[0], severity: 'Normal', note: '' })}>Log a problem</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={760} onRowClick={(d) => setOpen({ ...d, resolutionDraft: d.resolution ?? '' })} searchText={(d) => `${d.id} ${d.parcel} ${d.manifest}`} searchPlaceholder="Report, parcel or manifest"
        filters={[{ value: 'open', label: 'Open', test: (d) => d.status !== 'Resolved' }, { value: 'all', label: 'All' }]} />
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Log a parcel problem" size="md">
        {form && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('log', () => logDiscrepancy(form), 'Reported.')) { setForm(null); reload(); } }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <Field label="Parcel number" placeholder="MTF-TRK-…" value={form.parcel} onChange={(e) => setForm({ ...form, parcel: e.target.value.toUpperCase() })} autoFocus />
              <Field label="Load or manifest (optional)" value={form.manifest} onChange={(e) => setForm({ ...form, manifest: e.target.value.toUpperCase() })} />
              <Field as="select" label="Problem" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{DISCREPANCY_TYPES.map((t) => <option key={t}>{t}</option>)}</Field>
              <Field as="select" label="Priority" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>{['Normal', 'High', 'Urgent'].map((t) => <option key={t}>{t}</option>)}</Field>
            </div>
            <Field as="textarea" rows={3} label="What happened?" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'log'}>Log</Button></div>
          </form>
        )}
      </Modal>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `${open.id} · ${open.type}` : ''} size="md">
        {open && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm">{open.parcel} · {open.manifest}. {open.note} <span className="text-logo-slate">Logged by {open.by}.</span></p>
            {open.status === 'Resolved' ? <p className="font-body text-body-sm text-success">Resolved: {open.resolution}</p> : (
              <>
                <Field as="textarea" rows={2} label="Resolution" value={open.resolutionDraft} onChange={(e) => setOpen({ ...open, resolutionDraft: e.target.value })} />
                <div className="flex flex-wrap justify-end gap-sm">
                  {open.status === 'Open' && <Button variant="secondary" loading={busy === 'inv'} onClick={async () => { if (await run('inv', () => updateDiscrepancy(open.id, { status: 'Investigating' }), 'Marked as investigating.')) { setOpen(null); reload(); } }}>Investigating</Button>}
                  <Button loading={busy === 'res'} onClick={async () => { if (await run('res', () => updateDiscrepancy(open.id, { status: 'Resolved', resolution: open.resolutionDraft }), 'Resolved.')) { setOpen(null); reload(); } }}>Resolve</Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
