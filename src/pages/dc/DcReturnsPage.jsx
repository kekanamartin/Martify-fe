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
import { getDcReturns, inspectReturn, sendReturnOn } from '../../services/opsApi';
import { RETURN_GRADES } from '../../data/mockOps';

/**
 * Returns receiving & sorting (Stitch "Reverse Logistics"): returns arrive from Retail Points,
 * are inspected here, then go to the warehouse or back to the vendor. Refunds are decided
 * by Martify admin after inspection.
 */
export default function DcReturnsPage() {
  usePageTitle('Returns Receiving');
  const { data, reload } = useAsync(() => getDcReturns(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const columns = [
    { key: 'id', header: 'Return', render: (r) => <div><p className="tabular-nums text-on-surface">{r.id}</p><p className="font-label text-label text-logo-slate">{r.parcel}</p></div> },
    { key: 'name', header: 'Item', render: (r) => <div><p>{r.name}</p><p className="font-label text-label text-logo-slate">{r.reason}</p></div> },
    { key: 'from', header: 'From', render: (r) => r.from },
    { key: 'grade', header: 'Inspection', render: (r) => (r.grade ? <div><p>{r.grade}</p><p className="font-label text-label text-logo-slate">→ {r.destination}</p></div> : <span className="text-logo-slate">Not yet</span>) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (r) => (
      r.status === 'Received at DC' ? <Button size="sm" onClick={() => setForm({ ...r, grade: RETURN_GRADES[0], note: '' })}>Inspect</Button>
        : r.status === 'Inspected' ? <Button size="sm" variant="secondary" loading={busy === r.id} onClick={async () => { if (await run(r.id, () => sendReturnOn(r.id), `Sent: ${r.destination}.`)) reload(); }}>Send on</Button>
          : r.status === 'In transit to DC' ? <Button size="sm" variant="ghost" to="/dc/scanning">Scan in</Button> : null
    ) },
  ];
  return (
    <PortalPage title="Returns" description="Inspect each return and record its condition. Martify admin decides the refund from your grade and notes.">
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={880} searchText={(r) => `${r.id} ${r.parcel} ${r.name}`} searchPlaceholder="Return, parcel or item"
        filters={[{ value: 'todo', label: 'To do', test: (r) => ['Received at DC', 'Inspected', 'In transit to DC'].includes(r.status) }, { value: 'all', label: 'All' }]} />
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={`Inspect ${form?.id ?? ''}`} size="md">
        {form && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('insp', () => inspectReturn(form.id, form), 'Inspection saved. Admin can now decide the refund.')) { setForm(null); reload(); } }}>
            <p className="font-body text-body-sm">{form.name}. Customer's reason: {form.reason.toLowerCase()}.</p>
            <fieldset><legend className="font-label text-label text-logo-slate mb-xs">Condition grade</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                {RETURN_GRADES.map((g) => <label key={g} className="flex items-center gap-sm rounded-md border border-border p-md min-h-[48px] cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-muted"><input type="radio" name="grade" className="accent-primary w-5 h-5" checked={form.grade === g} onChange={() => setForm({ ...form, grade: g })} /><span className="font-body text-body-sm">{g}</span></label>)}
              </div>
            </fieldset>
            <Field as="textarea" rows={3} label="What did you find?" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'insp'}>Save inspection</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
