import { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Icon from '../ui/Icon';
import Modal from '../ui/Modal';
import { formatRand } from '../../utils/format';

const TYPES = [
  { value: 'TODAYS_DEAL', label: "Today's Deal" },
  { value: 'ONE_DAY_ONLY', label: 'One Day Only (24 hours at most)' },
  { value: 'SPECIAL_OFFER', label: 'Special Offer' },
];

/** `YYYY-MM-DDTHH:mm` in the browser's time zone, for <input type="datetime-local">. */
const localInput = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/**
 * Create or edit a promotion. Vendors pick from their own live products and always fund the
 * discount; admins also choose who funds it and can search every live product.
 */
export default function PromotionEditor({ open, onClose, initial, admin = false, searchProducts, onSave }) {
  const [form, setForm] = useState(() => ({
    type: initial?.type ?? 'TODAYS_DEAL',
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    startsAt: localInput(initial?.startsAt),
    endsAt: localInput(initial?.endsAt ?? new Date(Date.now() + 86400000).toISOString()),
    fundedBy: initial?.fundedBy ?? 'MARTIFY',
    active: initial?.active ?? true,
    items: (initial?.items ?? []).map((i) => ({ productId: i.productId, name: i.name, normalPrice: i.normalPrice, promoPrice: String(i.promoPrice), stockLimit: i.stockLimit ?? '' })),
  }));
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const search = async (text) => {
    setQuery(text);
    setOptions(await searchProducts(text));
  };
  const add = (p) => {
    if (form.items.some((i) => i.productId === p.id)) return;
    setForm((f) => ({ ...f, items: [...f.items, { productId: p.id, name: p.name, normalPrice: p.price, promoPrice: '', stockLimit: '' }] }));
  };
  const patchItem = (id, k, v) => setForm((f) => ({ ...f, items: f.items.map((i) => (i.productId === id ? { ...i, [k]: v } : i)) }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.title.trim().length < 3) errs.title = 'Enter a title (at least 3 characters).';
    if (!form.items.length) errs.items = 'Add at least one product.';
    if (new Date(form.endsAt) <= new Date(form.startsAt)) errs.endsAt = 'The end must be after the start.';
    if (form.type === 'ONE_DAY_ONLY' && new Date(form.endsAt) - new Date(form.startsAt) > 86400000) errs.endsAt = 'One Day Only can last 24 hours at most.';
    form.items.forEach((i) => { if (!(Number(i.promoPrice) > 0) || Number(i.promoPrice) >= i.normalPrice) errs[`item-${i.productId}`] = `Price must be below ${formatRand(i.normalPrice)}.`; });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const body = {
      type: form.type, title: form.title.trim(), description: form.description.trim() || undefined,
      startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString(), active: form.active,
      ...(admin ? { fundedBy: form.fundedBy } : {}),
      items: form.items.map((i) => ({ productId: i.productId, promoPrice: Number(i.promoPrice), stockLimit: i.stockLimit === '' ? null : Number(i.stockLimit) })),
    };
    try {
      await onSave(body);
    } catch (err) {
      setErrors({ form: err.message, ...(err.fields ?? {}) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit promotion' : 'New promotion'} size="lg">
      <form onSubmit={submit} noValidate className="p-xl grid grid-cols-1 sm:grid-cols-2 gap-lg">
        <Field as="select" label="Type" value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Field>
        <Field label="Title" value={form.title} onChange={set('title')} error={errors.title} required />
        <Field label="Starts" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} />
        <Field label="Ends" type="datetime-local" value={form.endsAt} onChange={set('endsAt')} error={errors.endsAt} />
        {admin && (
          <Field as="select" label="Who pays for the discount" value={form.fundedBy} onChange={set('fundedBy')}>
            <option value="MARTIFY">Martify</option><option value="VENDOR">Vendor</option><option value="SHARED">Shared</option>
          </Field>
        )}
        <Field className="sm:col-span-2" label="Description (optional)" value={form.description} onChange={set('description')} />

        <div className="sm:col-span-2 space-y-sm">
          <Field label="Add a product" placeholder="Search by product name" value={query} onChange={(e) => search(e.target.value)} icon="search" />
          {options.length > 0 && (
            <ul className="max-h-40 overflow-y-auto divide-y divide-border rounded-md border border-border">
              {options.map((p) => (
                <li key={p.id}><button type="button" onClick={() => add(p)} className="w-full flex items-center justify-between gap-md px-md py-sm text-left font-body text-body-sm hover:bg-muted"><span>{p.name}</span><span className="tabular-nums text-logo-slate">{formatRand(p.price)}</span></button></li>
              ))}
            </ul>
          )}
          {errors.items && <p role="alert" className="font-label text-label text-error">{errors.items}</p>}
          {form.items.map((i) => (
            <div key={i.productId} className="grid grid-cols-12 gap-sm items-end rounded-md border border-border p-md">
              <p className="col-span-12 sm:col-span-5 font-body text-body-sm text-on-surface">{i.name}<span className="block font-label text-label text-logo-slate">Now {formatRand(i.normalPrice)}</span></p>
              <Field className="col-span-5 sm:col-span-3" label="Promo price" type="number" min="0" step="0.01" value={i.promoPrice} onChange={(e) => patchItem(i.productId, 'promoPrice', e.target.value)} error={errors[`item-${i.productId}`]} />
              <Field className="col-span-5 sm:col-span-3" label="Stock limit" type="number" min="1" step="1" placeholder="No limit" value={i.stockLimit} onChange={(e) => patchItem(i.productId, 'stockLimit', e.target.value)} />
              <button type="button" aria-label={`Remove ${i.name}`} onClick={() => setForm((f) => ({ ...f, items: f.items.filter((x) => x.productId !== i.productId) }))} className="col-span-2 sm:col-span-1 inline-flex items-center justify-center h-11 text-logo-slate hover:text-error"><Icon name="delete" /></button>
            </div>
          ))}
        </div>
        {errors.form && <p role="alert" className="sm:col-span-2 font-label text-label text-error">{errors.form}</p>}
        <div className="sm:col-span-2 flex justify-end gap-sm"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{initial ? 'Save promotion' : 'Create promotion'}</Button></div>
      </form>
    </Modal>
  );
}

PromotionEditor.propTypes = {
  open: PropTypes.bool.isRequired, onClose: PropTypes.func.isRequired, initial: PropTypes.object, admin: PropTypes.bool,
  searchProducts: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired,
};
