import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { addAdjustment, getAdjustments, getBins } from '../../services/opsApi';
import { ADJUSTMENT_REASONS } from '../../data/mockOps';
import { cx, formatDateTime } from '../../utils/format';

/** Stock adjustments & cycle counts (Stitch "Stock Adjustments & Cycle Counts"). Every change keeps who, when and why. */
export default function WarehouseAdjustmentsPage() {
  usePageTitle('Stock Adjustments');
  const { data, reload } = useAsync(() => Promise.all([getAdjustments(), getBins()]), []);
  const [adjustments, bins] = data ?? [];
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const bin = bins?.find((b) => b.bin === form?.bin);
  const counted = form?.mode === 'count' && form.count !== '' ? Number(form.count) - (bin?.onHand ?? 0) : null;

  const save = async (e) => {
    e.preventDefault();
    const delta = form.mode === 'count' ? counted : Number(form.delta);
    if (await run('save', () => addAdjustment({ bin: form.bin, delta, reason: form.reason, note: form.note }), 'Adjustment recorded.')) { setForm(null); reload(); }
  };

  const columns = [
    { key: 'id', header: 'Ref', render: (a) => <span className="tabular-nums">{a.id}</span> },
    { key: 'name', header: 'Product & shelf', render: (a) => <div><p className="text-on-surface">{a.name}</p><p className="font-label text-label text-logo-slate tabular-nums">{a.sku} · {a.bin}</p></div> },
    { key: 'delta', header: 'Change', align: 'right', render: (a) => <span className={cx('tabular-nums', a.delta < 0 ? 'text-error' : 'text-success')}>{a.delta > 0 ? '+' : ''}{a.delta}</span> },
    { key: 'reason', header: 'Reason', render: (a) => <div><p>{a.reason}</p>{a.note && <p className="font-label text-label text-logo-slate">{a.note}</p>}</div> },
    { key: 'by', header: 'By', render: (a) => <div><p>{a.by}</p><p className="font-label text-label text-logo-slate tabular-nums">{formatDateTime(a.at)}</p></div> },
  ];

  return (
    <PortalPage title="Stock adjustments" description="Use a cycle count to enter what is physically on the shelf; the system works out the difference."
      actions={<Button icon="add" onClick={() => setForm({ mode: 'count', bin: bins?.[0]?.bin ?? '', count: '', delta: '', reason: ADJUSTMENT_REASONS[0], note: '' })} disabled={!bins}>New adjustment</Button>}>
      <DataTable columns={columns} rows={adjustments ?? []} loading={!data} minWidth={760} searchText={(a) => `${a.id} ${a.name} ${a.bin} ${a.reason}`} searchPlaceholder="Ref, product, shelf or reason" />
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="New stock adjustment" size="md">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <Field as="select" label="Shelf" value={form.bin} onChange={(e) => setForm({ ...form, bin: e.target.value })}>
              {bins.map((b) => <option key={b.bin} value={b.bin}>{b.bin} · {b.name} ({b.onHand} on hand)</option>)}
            </Field>
            <div className="flex gap-sm" role="radiogroup" aria-label="Type">
              {[['count', 'Cycle count'], ['delta', 'Add or remove']].map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={form.mode === v} onClick={() => setForm({ ...form, mode: v })} className={cx('flex-1 rounded-md border px-md py-sm font-body text-body-sm min-h-[44px]', form.mode === v ? 'border-primary bg-muted text-primary' : 'border-border')}>{l}</button>
              ))}
            </div>
            {form.mode === 'count' ? (
              <Field type="number" min="0" inputMode="numeric" label="Units counted on the shelf" value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })}
                hint={counted !== null ? `System shows ${bin.onHand}. Change: ${counted > 0 ? '+' : ''}${counted}` : `System shows ${bin?.onHand ?? 0}`} />
            ) : (
              <Field type="number" inputMode="numeric" label="Change in units (use − to remove)" value={form.delta} onChange={(e) => setForm({ ...form, delta: e.target.value })} />
            )}
            <Field as="select" label="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>{ADJUSTMENT_REASONS.map((r) => <option key={r}>{r}</option>)}</Field>
            <Field as="textarea" rows={2} label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Record</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
