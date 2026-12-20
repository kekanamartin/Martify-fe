import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import PromotionEditor from '../../components/portal/PromotionEditor';
import PromotionTable from '../../components/portal/PromotionTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { shopApi } from '../../services/shopApi';
import { getProducts } from '../../services/apiStubs';
import { getVendors } from '../../services/adminLive';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand, saInputToIso, toSaInput } from '../../utils/format';

const COUPON_STATE = { live: ['success', 'Live'], scheduled: ['info', 'Scheduled'], expired: ['outline', 'Expired'], used_up: ['outline', 'Used up'], inactive: ['danger', 'Switched off'] };
const dateInput = (iso) => toSaInput(iso);
const EMPTY = { code: '', description: '', type: 'PERCENTAGE', value: '', maxDiscount: '', minSpend: '', startsAt: dateInput(new Date().toISOString()), endsAt: dateInput(new Date(Date.now() + 30 * 86400000).toISOString()), usageLimit: '', perCustomerLimit: '1', fundedBy: 'MARTIFY', vendorSharePct: '50', vendor: '', active: true };

/** Create or edit a coupon. */
function CouponEditor({ initial, vendors, onClose, onSaved }) {
  const [f, setF] = useState(initial ? { ...EMPTY, ...Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v ?? ''])), startsAt: dateInput(initial.startsAt), endsAt: dateInput(initial.endsAt), vendor: initial.vendor?.id ?? '' } : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const num = (v) => (v === '' || v === null ? null : Number(v));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = {
      code: f.code.trim(), description: f.description || undefined, type: f.type, value: Number(f.value), maxDiscount: num(f.maxDiscount), minSpend: Number(f.minSpend || 0),
      startsAt: saInputToIso(f.startsAt), endsAt: saInputToIso(f.endsAt),
      usageLimit: num(f.usageLimit), perCustomerLimit: Number(f.perCustomerLimit || 1), fundedBy: f.fundedBy,
      vendorSharePct: f.fundedBy === 'SHARED' ? Number(f.vendorSharePct) : undefined, vendor: f.fundedBy === 'MARTIFY' ? undefined : f.vendor, active: Boolean(f.active),
    };
    try {
      await (initial ? shopApi.adminUpdateCoupon(initial.id, body) : shopApi.adminCreateCoupon(body));
      onSaved();
    } catch (err) {
      setErrors({ form: err.message, ...(err.fields ?? {}) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.code}` : 'New coupon'} size="lg" padded={false}>
      <form onSubmit={submit} noValidate className="p-xl grid grid-cols-1 sm:grid-cols-3 gap-lg">
        <Field label="Code" value={f.code} onChange={set('code')} error={errors.code} disabled={Boolean(initial)} required />
        <Field as="select" label="Type" value={f.type} onChange={set('type')}><option value="PERCENTAGE">Percentage off</option><option value="FIXED">Fixed amount off</option></Field>
        <Field label={f.type === 'PERCENTAGE' ? 'Percent off' : 'Rand off'} type="number" min="0" step="0.01" value={f.value} onChange={set('value')} error={errors.value} required />
        {f.type === 'PERCENTAGE' && <Field label="Maximum discount (R)" type="number" min="0" value={f.maxDiscount} onChange={set('maxDiscount')} error={errors.maxDiscount} hint="Optional" />}
        <Field label="Minimum spend (R)" type="number" min="0" value={f.minSpend} onChange={set('minSpend')} error={errors.minSpend} />
        <Field label="Starts (South African time)" type="datetime-local" value={f.startsAt} onChange={set('startsAt')} error={errors.startsAt} />
        <Field label="Ends (South African time)" type="datetime-local" value={f.endsAt} onChange={set('endsAt')} error={errors.endsAt} />
        <Field label="Total uses allowed" type="number" min="1" value={f.usageLimit} onChange={set('usageLimit')} error={errors.usageLimit} hint="Empty = no limit" />
        <Field label="Uses per customer" type="number" min="1" value={f.perCustomerLimit} onChange={set('perCustomerLimit')} error={errors.perCustomerLimit} />
        <Field as="select" label="Who pays" value={f.fundedBy} onChange={set('fundedBy')}><option value="MARTIFY">Martify</option><option value="VENDOR">Vendor</option><option value="SHARED">Shared</option></Field>
        {f.fundedBy !== 'MARTIFY' && <Field as="select" label="Vendor" value={f.vendor} onChange={set('vendor')} error={errors.vendor}><option value="">Choose a vendor</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Field>}
        {f.fundedBy === 'SHARED' && <Field label="Vendor share (%)" type="number" min="1" max="99" value={f.vendorSharePct} onChange={set('vendorSharePct')} error={errors.vendorSharePct} />}
        <Field className="sm:col-span-3" label="Description (optional)" value={f.description} onChange={set('description')} />
        {errors.form && <p role="alert" className="sm:col-span-3 font-label text-label text-error">{errors.form}</p>}
        <div className="sm:col-span-3 flex justify-end gap-sm"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{initial ? 'Save coupon' : 'Create coupon'}</Button></div>
      </form>
    </Modal>
  );
}

/** Admin › Promotions & coupons: create, edit and switch off. Nothing is ever deleted. */
export default function AdminPromotionsPage() {
  usePageTitle('Promotions & Coupons');
  const { toast } = useToast();
  const [tab, setTab] = useState('promotions');
  const promos = useAsync(() => shopApi.adminPromotions(), []);
  const coupons = useAsync(() => shopApi.adminCoupons(), []);
  const vendors = useAsync(() => getVendors(), []);
  const [promoEditor, setPromoEditor] = useState(null);
  const [couponEditor, setCouponEditor] = useState(null);

  const searchProducts = async (text) => (text.trim().length < 2 ? [] : (await getProducts({ q: text.trim(), pageSize: 8 })).items);
  const savePromo = async (body) => {
    if (promoEditor.initial) await shopApi.adminUpdatePromotion(promoEditor.initial.id, body);
    else await shopApi.adminCreatePromotion(body);
    toast('Promotion saved.');
    setPromoEditor(null);
    promos.reload();
  };
  const endPromo = async (p) => { try { await shopApi.adminEndPromotion(p.id); toast('Promotion switched off.'); promos.reload(); } catch (err) { toast(err.message, { tone: 'error' }); } };
  const startCoupon = async (c) => { try { await shopApi.adminActivateCoupon(c.id); toast(`${c.code} switched on.`); coupons.reload(); } catch (err) { toast(err.message, { tone: 'error' }); } };
  const startPromo = async (p) => { try { await shopApi.adminActivatePromotion(p.id); toast('Promotion switched on.'); promos.reload(); } catch (err) { toast(err.message, { tone: 'error' }); } };
  const endCoupon = async (c) => { try { await shopApi.adminDeactivateCoupon(c.id); toast(`${c.code} switched off.`); coupons.reload(); } catch (err) { toast(err.message, { tone: 'error' }); } };

  return (
    <PortalPage title="Promotions & coupons" description="Deals shown on the storefront and coupon codes for the checkout." actions={<Button icon="add" onClick={() => (tab === 'promotions' ? setPromoEditor({}) : setCouponEditor({}))}>{tab === 'promotions' ? 'New promotion' : 'New coupon'}</Button>}>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'promotions', label: 'Promotions' }, { value: 'coupons', label: 'Coupons' }]} />
      {tab === 'promotions' ? (
        <AsyncState query={promos}>
          {({ items }) => items.length === 0 ? <EmptyState icon="local_offer" title="No promotions yet" action={<Button onClick={() => setPromoEditor({})}>Create a promotion</Button>}>Live promotions show on Today's Deals, One Day Only and Special Offers.</EmptyState>
            : <PromotionTable items={items} showVendor onEdit={(p) => setPromoEditor({ initial: p })} onEnd={endPromo} onStart={startPromo} />}
        </AsyncState>
      ) : (
        <AsyncState query={coupons}>
          {({ items }) => items.length === 0 ? <EmptyState icon="sell" title="No coupons yet" action={<Button onClick={() => setCouponEditor({})}>Create a coupon</Button>}>Customers enter a coupon code in their cart or at checkout.</EmptyState> : (
            <div className="bg-surface border border-border rounded-md overflow-x-auto">
              <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 900 }}>
                <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr>{['Code', 'Discount', 'Min spend', 'Valid', 'Used', 'Paid by', 'State', ''].map((h) => <th key={h} className="px-lg py-md font-normal">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-border">
                  {items.map((c) => {
                    const [tone, label] = COUPON_STATE[c.state] ?? ['outline', c.state];
                    return (
                      <tr key={c.id}>
                        <td className="px-lg py-md font-medium">{c.code}</td>
                        <td className="px-lg py-md tabular-nums">{c.type === 'PERCENTAGE' ? `${c.value}%${c.maxDiscount ? ` (max ${formatRand(c.maxDiscount)})` : ''}` : formatRand(c.value)}</td>
                        <td className="px-lg py-md tabular-nums">{formatRand(c.minSpend)}</td>
                        <td className="px-lg py-md whitespace-nowrap">{formatDateTime(c.startsAt)} to {formatDateTime(c.endsAt)}</td>
                        <td className="px-lg py-md tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                        <td className="px-lg py-md">{c.fundedBy.toLowerCase()}{c.vendor && ` (${c.vendor.name})`}</td>
                        <td className="px-lg py-md"><Badge tone={tone} size="sm">{label}</Badge></td>
                        <td className="px-lg py-md"><div className="flex flex-wrap gap-xs justify-end"><Button size="sm" variant="secondary" onClick={() => setCouponEditor({ initial: c })}>Edit</Button>{c.active ? <Button size="sm" variant="ghost" onClick={() => endCoupon(c)}>Switch off</Button> : <Button size="sm" variant="ghost" onClick={() => startCoupon(c)}>Switch on</Button>}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AsyncState>
      )}
      {promoEditor && <PromotionEditor open admin onClose={() => setPromoEditor(null)} initial={promoEditor.initial} searchProducts={searchProducts} onSave={savePromo} />}
      {couponEditor && <CouponEditor initial={couponEditor.initial} vendors={vendors.data ?? []} onClose={() => setCouponEditor(null)} onSaved={() => { toast('Coupon saved.'); setCouponEditor(null); coupons.reload(); }} />}
    </PortalPage>
  );
}
