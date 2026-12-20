import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import OpsList from '../../components/ops/OpsList';
import Section from '../../components/ops/Section';
import { fetchAll, wh } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

const key = (r) => `${r.warehouseId}|${r.item.productId}|${r.item.variantId ?? ''}`;

/** Manual stock changes. Every change needs a reason from the list set by administrators and is written to the ledger. */
export default function WarehouseAdjustmentsPage() {
  usePageTitle('Stock adjustments');
  const stock = useAsync(() => fetchAll(wh.stock), []);
  const history = useAsync(() => wh.movements({ type: 'adjustment', pageSize: 20 }), []);
  const me = useAsync(() => wh.me(), []);
  const [form, setForm] = useState({ line: '', delta: '', bucket: 'ON_HAND', reason: '', note: '', bin: '' });
  const [errors, setErrors] = useState({});
  const [run, busy] = useAction();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const list = me.data?.settings.adjustmentReasons ?? [];
  const line = stock.data?.items.find((r) => key(r) === form.line);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!line) errs.line = 'Choose a product.';
    const delta = Number(form.delta);
    if (!Number.isInteger(delta) || delta === 0) errs.delta = 'Enter a whole number other than 0. Use a minus sign to remove units.';
    if (!form.reason) errs.reason = 'Choose a reason.';
    if (form.reason === 'Other' && !form.note.trim()) errs.note = 'Add a short note for “Other”.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = { warehouseId: line.warehouseId, productId: line.item.productId, variantId: line.item.variantId, delta, bucket: form.bucket, reason: form.reason, note: form.note.trim() || undefined, locationCode: form.bin.trim() || undefined };
    try {
      const res = await run('save', () => wh.adjust(body), (r) => `Saved: ${r.before} → ${r.after}.`);
      if (res) { setForm((f) => ({ ...f, delta: '', note: '' })); stock.reload(); history.reload(); }
    } catch { /* shown by useAction */ }
  };

  return (
    <PortalPage title="Stock adjustments" description="Correct the count after a stock take, or record damaged or lost units.">
      <Section title="New adjustment">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-md" noValidate>
          <Field as="select" label="Product" className="sm:col-span-2" value={form.line} onChange={set('line')} error={errors.line}>
            <option value="">{stock.loading ? 'Loading…' : stock.error ? 'Could not load products' : 'Choose a product'}</option>
            {stock.data?.items.map((r) => <option key={key(r)} value={key(r)}>{r.item.name}{r.item.option ? ` · ${r.item.option}` : ''} ({r.warehouse}, on hand {r.onHand})</option>)}
          </Field>
          <Field label="Change in units" type="number" inputMode="numeric" value={form.delta} onChange={set('delta')} error={errors.delta} hint="+5 adds five units, -2 removes two." />
          <Field as="select" label="Which stock" value={form.bucket} onChange={set('bucket')}>
            <option value="ON_HAND">On the shelf</option>
            <option value="DAMAGED">Damaged</option>
          </Field>
          <Field as="select" label="Reason" value={form.reason} onChange={set('reason')} error={errors.reason}>
            <option value="">Choose a reason</option>
            {list.map((r) => <option key={r}>{r}</option>)}
          </Field>
          <Field label="Bin (optional)" value={form.bin} onChange={(e) => setForm((f) => ({ ...f, bin: e.target.value.toUpperCase() }))} />
          <Field as="textarea" label="Note" className="sm:col-span-2" value={form.note} onChange={set('note')} error={errors.note} inputClassName="min-h-[80px]" />
          <div className="sm:col-span-2"><Button type="submit" size="lg" loading={busy === 'save'} icon="save">Save adjustment</Button></div>
        </form>
      </Section>
      <Section title="Recent adjustments">
        <OpsList query={history} empty="No adjustments yet" emptyIcon="history"
          columns={[
            { key: 'at', header: 'When', render: (m) => formatDateTime(m.at) },
            { key: 'product', header: 'Product' },
            { key: 'quantity', header: 'Units', align: 'right', render: (m) => (m.quantity > 0 ? `+${m.quantity}` : m.quantity) },
            { key: 'ba', header: 'Before → after', align: 'right', render: (m) => `${m.before} → ${m.after}` },
            { key: 'reason', header: 'Reason', render: (m) => [m.reason, m.note].filter(Boolean).join(' · ') },
            { key: 'by', header: 'Who' },
          ]} />
      </Section>
    </PortalPage>
  );
}
