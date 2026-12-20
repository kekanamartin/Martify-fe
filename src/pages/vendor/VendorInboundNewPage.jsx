import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Section from '../../components/ops/Section';
import { vendorIn } from '../../services/logisticsApi';
import { getVendorProducts } from '../../services/vendorApi';

const optionText = (o) => Object.values(o ?? {}).join(' / ');

/** Create an inbound shipment: choose the warehouse, add products (and options) with quantities. */
export default function VendorInboundNewPage() {
  usePageTitle('New Inbound Shipment');
  const navigate = useNavigate();
  const [run, busy] = useAction();
  const whs = useAsync(() => vendorIn.warehouses(), []);
  const prods = useAsync(() => getVendorProducts(), []);
  const [form, setForm] = useState({ warehouseId: '', carrier: '', expectedAt: '', notes: '' });
  const [lines, setLines] = useState([{ key: 1, productId: '', variantId: '', quantity: '' }]);
  const [errors, setErrors] = useState({});
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); if (k === 'warehouseId') setErrors((e) => ({ ...e, warehouseId: undefined })); };
  // Editing a line clears its own messages and the "listed twice" message, which is checked again on the next send.
  const setLine = (key, patch) => {
    setLines((l) => l.map((x) => (x.key === key ? { ...x, ...patch } : x)));
    setErrors((e) => ({ ...e, form: undefined, [`p${key}`]: undefined, [`v${key}`]: undefined, [`q${key}`]: undefined }));
  };
  const addLine = () => setLines((l) => [...l, { key: Math.max(...l.map((x) => x.key)) + 1, productId: '', variantId: '', quantity: '' }]);

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.warehouseId) err.warehouseId = 'Choose a warehouse.';
    const items = [];
    lines.forEach((l) => {
      const p = prods.data?.find((x) => x.uuid === l.productId);
      if (!p) err[`p${l.key}`] = 'Choose a product.';
      else if (p.variantRows?.length && !l.variantId) err[`v${l.key}`] = 'Choose the option.';
      const q = Number(l.quantity);
      if (!Number.isInteger(q) || q < 1) err[`q${l.key}`] = 'Enter a whole number, at least 1.';
      if (p && Number.isInteger(q) && q >= 1) items.push({ productId: p.uuid, ...(l.variantId ? { variantId: l.variantId } : {}), quantity: q });
    });
    // Only products that were really chosen count; an empty line is never a duplicate.
    const chosen = lines.filter((l) => l.productId).map((l) => `${l.productId}|${l.variantId || ''}`);
    if (new Set(chosen).size !== chosen.length) err.form = 'The same product is listed twice. Add its units on one line.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const body = { warehouseId: form.warehouseId, items, ...(form.carrier ? { carrier: form.carrier } : {}), ...(form.notes ? { notes: form.notes } : {}), ...(form.expectedAt ? { expectedAt: new Date(`${form.expectedAt}T12:00:00+02:00`).toISOString() } : {}) };
    const s = await run('create', () => vendorIn.create(body), (r) => `Shipment ${r.reference} created. Print the labels and stick them on your boxes.`);
    if (s) navigate(`/vendor/inbound-shipments/${s.id}`);
  };

  return (
    <PortalPage title="New inbound shipment" description="Tell the warehouse what is coming." crumbs={[{ label: 'Inbound shipments', to: '/vendor/inbound-shipments' }, { label: 'New' }]}>
      <AsyncState query={whs}>
        {(w) => (
          <AsyncState query={prods}>
            {(products) => {
              const usable = products.filter((p) => p.fulfilment === 'warehouse');
              if (!w.items.some((x) => x.active)) return <EmptyState icon="warehouse" title="No warehouses are open yet">You can send stock once a warehouse is open.</EmptyState>;
              if (!usable.length) return <EmptyState icon="inventory_2" title="No products are set to Warehouse fulfilment">Open a product and choose “Martify warehouse” as its fulfilment first. Then you can send stock here.</EmptyState>;
              return (
                <form onSubmit={submit} className="space-y-lg max-w-3xl" noValidate>
                  <Section title="Where is it going?">
                    <Field as="select" label="Warehouse" required value={form.warehouseId} onChange={(e) => set('warehouseId', e.target.value)} error={errors.warehouseId}>
                      <option value="">Choose a warehouse</option>
                      {w.items.filter((x) => x.active).map((x) => <option key={x.uuid} value={x.uuid}>{x.name} · {x.city}</option>)}
                    </Field>
                    <div className="grid sm:grid-cols-2 gap-md">
                      <Field label="Courier or carrier (optional)" value={form.carrier} onChange={(e) => set('carrier', e.target.value)} maxLength={80} />
                      <Field label="Expected arrival (optional)" type="date" value={form.expectedAt} onChange={(e) => set('expectedAt', e.target.value)} />
                    </div>
                    <Field as="textarea" label="Notes for the warehouse (optional)" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} inputClassName="min-h-[80px]" />
                  </Section>
                  <Section title="What are you sending?">
                    {lines.map((l) => {
                      const p = usable.find((x) => x.uuid === l.productId);
                      return (
                        <div key={l.key} className="grid gap-md sm:grid-cols-[2fr_1.5fr_1fr_auto] items-start">
                          <Field as="select" label="Product" value={l.productId} onChange={(e) => setLine(l.key, { productId: e.target.value, variantId: '' })} error={errors[`p${l.key}`]}>
                            <option value="">Choose a product</option>
                            {usable.map((x) => <option key={x.uuid} value={x.uuid}>{x.name} ({x.sku})</option>)}
                          </Field>
                          {p?.variantRows?.length ? (
                            <Field as="select" label="Option" value={l.variantId} onChange={(e) => setLine(l.key, { variantId: e.target.value })} error={errors[`v${l.key}`]}>
                              <option value="">Choose an option</option>
                              {p.variantRows.map((v) => <option key={v.id} value={v.id}>{optionText(v.options)} ({v.sku})</option>)}
                            </Field>
                          ) : <div className="hidden sm:block" />}
                          <Field label="Units" type="number" min="1" inputMode="numeric" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} error={errors[`q${l.key}`]} />
                          <div className="sm:pt-[26px]">{lines.length > 1 && <Button type="button" variant="ghost" icon="delete" aria-label="Remove this line" onClick={() => { setLines((x) => x.filter((y) => y.key !== l.key)); setErrors((e) => ({ ...e, form: undefined })); }} />}</div>
                        </div>
                      );
                    })}
                    {errors.form && <p role="alert" className="font-body text-body-sm text-error">{errors.form}</p>}
                    <Button type="button" variant="secondary" icon="add" onClick={addLine}>Add another product</Button>
                  </Section>
                  <div className="flex gap-sm"><Button type="submit" size="lg" loading={busy === 'create'}>Create shipment</Button><Button to="/vendor/inbound-shipments" variant="ghost" size="lg">Cancel</Button></div>
                </form>
              );
            }}
          </AsyncState>
        )}
      </AsyncState>
    </PortalPage>
  );
}
