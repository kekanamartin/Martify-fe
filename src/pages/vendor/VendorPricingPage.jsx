import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorProducts, getVendorPromotions, proposePromotion, toggleCoupon, withdrawPromotion } from '../../services/vendorApi';
import { productById } from '../../data/mockProducts';
import { useToast } from '../../context/ToastContext';
import { discountPercent, formatDate, formatRand } from '../../utils/format';

const TYPES = ["Today's Deal", 'One Day Only', 'Special Offer'];
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Pricing & promotions (Stitch "Pricing & Promotions"). Vendors propose deals and
 * Martify approves them before they go live; the vendor funds the discount.
 */
export default function VendorPricingPage() {
  usePageTitle('Pricing & Promotions');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getVendorPromotions(), []);
  const products = useAsync(() => getVendorProducts(), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: TYPES[0], productId: '', price: '', startsAt: today(), endsAt: today() });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const product = productById[form.productId];

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await proposePromotion({ ...form, price: Number(form.price), endsAt: form.type === 'One Day Only' ? form.startsAt : form.endsAt });
      toast('Sent to Martify for approval.');
      setOpen(false);
      reload();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn, msg) => {
    try { await fn(); toast(msg); reload(); } catch (ex) { toast(ex.message, { tone: 'error' }); }
  };

  return (
    <PortalPage title="Pricing & promotions" description="Propose deals for Martify to feature. You fund the discount; Martify approves each one." actions={<Button icon="add" onClick={() => { setErr(''); setOpen(true); }}>Propose a deal</Button>}>
      {loading ? <Skeleton className="h-64" /> : (
        <>
          <section className="space-y-md">
            <h2 className="font-title text-title-md text-on-surface">Deals</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
              {data.promotions.map((p, i) => {
                const prod = productById[p.productId];
                return (
                  <li key={p.id} className="stagger-item bg-surface border border-border rounded-md p-lg flex flex-col gap-sm" style={{ '--i': i }}>
                    <div className="flex items-center justify-between gap-sm">
                      <Badge tone={p.type === 'One Day Only' ? 'promo' : 'primary'} size="sm">{p.type}</Badge>
                      <StatusBadge status={p.status} size="sm" />
                    </div>
                    <div className="flex items-center gap-md">
                      <img src={prod?.images[0]} alt="" className="w-14 h-14 rounded object-cover bg-muted" />
                      <div className="min-w-0">
                        <p className="font-body text-body-medium text-on-surface truncate">{prod?.name}</p>
                        <p className="font-body text-body-sm tabular-nums"><span className="text-tertiary">{formatRand(p.price)}</span> <s className="text-logo-slate">{formatRand(p.wasPrice)}</s> · {discountPercent(p.price, p.wasPrice)}% off</p>
                      </div>
                    </div>
                    <p className="font-label text-label text-logo-slate">{p.startsAt === p.endsAt ? formatDate(p.startsAt) : `${formatDate(p.startsAt)} – ${formatDate(p.endsAt)}`} · funded by {p.fundedBy.toLowerCase()}{p.redemptions ? ` · ${p.redemptions} sold` : ''}</p>
                    {p.status === 'Awaiting Martify approval' && (
                      <Button variant="link" size="sm" className="self-start" onClick={() => act(() => withdrawPromotion(p.id), 'Proposal withdrawn.')}>Withdraw proposal</Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-md">
            <h2 className="font-title text-title-md text-on-surface">Store coupons</h2>
            <ul className="space-y-sm">
              {data.coupons.map((c) => (
                <li key={c.code} className="bg-surface border border-border rounded-md p-lg flex flex-col sm:flex-row sm:items-center gap-md">
                  <code className="self-start rounded border border-dashed border-primary px-md py-xs font-body text-body-medium text-primary tracking-wider">{c.code}</code>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-body-sm text-on-surface">{c.description}</p>
                    <p className="font-label text-label text-logo-slate">Used {c.used} of {c.useLimit} · ends {formatDate(c.endsAt)} · funded by {c.fundedBy.toLowerCase()}</p>
                  </div>
                  <StatusBadge status={c.status} size="sm" />
                  <Button size="sm" variant="secondary" onClick={() => act(() => toggleCoupon(c.code), c.status === 'Active' ? 'Coupon paused.' : 'Coupon active again.')}>{c.status === 'Active' ? 'Pause' : 'Resume'}</Button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Propose a deal" size="md">
        <form onSubmit={submit} noValidate className="space-y-lg">
          <Field as="select" label="Deal type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </Field>
          <Field as="select" label="Product" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
            <option value="">Choose a product</option>
            {(products.data ?? []).filter((p) => p.status === 'Published').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Field>
          <Field label="Deal price (R)" inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} hint={product ? `Now ${formatRand(product.price)}${Number(form.price) > 0 && Number(form.price) < product.price ? ` · ${discountPercent(Number(form.price), product.price)}% off` : ''}` : undefined} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field type="date" label={form.type === 'One Day Only' ? 'Day' : 'Starts'} min={today()} value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            {form.type !== 'One Day Only' && <Field type="date" label="Ends" min={form.startsAt} value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />}
          </div>
          {err && <p role="alert" className="font-body text-body-sm text-error">{err}</p>}
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Send for approval</Button>
          </div>
        </form>
      </Modal>
    </PortalPage>
  );
}
