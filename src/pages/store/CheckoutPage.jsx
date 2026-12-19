import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Checkbox from '../../components/ui/Checkbox';
import OrderSummary from '../../components/ecommerce/OrderSummary';
import CouponForm from '../../components/ecommerce/CouponForm';
import { getRetailPoints, placeOrder } from '../../services/apiStubs';
import { computeTotals } from '../../services/pricing';
import { settings } from '../../data/mockSettings';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cx, formatRand } from '../../utils/format';

const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];

/** Numbered checkout section heading. */
function Step({ n, title, children, done }) {
  return (
    <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
      <h2 className="flex items-center gap-md font-title text-title-md text-on-surface mb-lg">
        <span className={cx('inline-flex items-center justify-center w-8 h-8 rounded-full font-label text-label', done ? 'bg-primary text-on-primary' : 'bg-muted text-primary')}>
          {done ? <span className="material-symbols-outlined text-body" aria-hidden="true">check</span> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Checkout (Stitch "Checkout"): contact details, delivery or Retail Point
 * collection, payment via PayFast redirect, Terms acceptance and cooling-off notice.
 * One checkout creates one master order split into vendor sub-orders.
 */
export default function CheckoutPage() {
  usePageTitle('Checkout');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { lines, coupon, method, setMethod, clear } = useCart();
  const { data: points } = useAsync(() => getRetailPoints(), []);

  const defaultAddress = user?.addresses?.find((a) => a.isDefault);
  const [contact, setContact] = useState({ email: user?.email ?? '', mobile: user?.mobile ?? '' });
  const [rpId, setRpId] = useState(user?.preferredRetailPointId ?? 'RP-04');
  const [address, setAddress] = useState(defaultAddress ?? { recipient: '', line1: '', line2: '', suburb: '', city: '', province: 'Gauteng', postalCode: '', phone: '' });
  const [useWallet, setUseWallet] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  const walletCredit = useWallet ? user?.walletBalance ?? 0 : 0;
  const totals = computeTotals(lines, { method, coupon, walletCredit });

  if (!totals.hydrated.length && !placing) return <Navigate to="/cart" replace />;

  const validate = () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) e.email = 'Enter a valid email address.';
    if (!/^(\+27|0)[6-8]\d{8}$/.test(contact.mobile.replace(/\s/g, ''))) e.mobile = 'Enter a South African mobile number, e.g. 082 555 0148.';
    if (totals.method === 'home') {
      ['recipient', 'line1', 'suburb', 'city'].forEach((k) => { if (!address[k]?.trim()) e[k] = 'Required.'; });
      if (!/^\d{4}$/.test(address.postalCode ?? '')) e.postalCode = 'Use a 4-digit postal code.';
    }
    if (!acceptTerms) e.terms = 'Please accept the Terms and Conditions to continue.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = async (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast('Please check the highlighted fields.', { tone: 'error' });
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    setPlacing(true);
    try {
      // TODO: Replace with real API. The server creates the order and returns the PayFast
      // redirect URL; payment is confirmed only by the server-side ITN check.
      const order = await placeOrder({ lines, method: totals.method, retailPointId: rpId, address, coupon, walletCredit, contact, simulateFailure });
      if (order.status !== 'Payment failed') clear();
      navigate(`/payment/result?order=${order.id}&status=${order.status === 'Payment failed' ? 'failed' : 'success'}`, { replace: true, state: { order } });
    } catch (err) {
      toast(err.message, { tone: 'error' });
      setPlacing(false);
    }
  };

  const set = (setter, key) => (e) => setter((s) => ({ ...s, [key]: e.target.value }));

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="flex flex-wrap items-center justify-between gap-md mb-xl lg:mb-2xl">
        <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">Checkout</h1>
        <Link to="/cart" className="inline-flex items-center gap-xs font-navigation text-navigation text-primary hover:underline"><Icon name="arrow_back" className="text-body" />Back to cart</Link>
      </div>

      <form onSubmit={pay} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <div className="lg:col-span-7 space-y-lg">
          <Step n={1} title="Contact details" done={Boolean(contact.email && contact.mobile)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <Field label="Email for order updates" type="email" autoComplete="email" value={contact.email} onChange={set(setContact, 'email')} error={errors.email} required />
              <Field label="Mobile (SMS collection PIN)" type="tel" autoComplete="tel" inputMode="tel" value={contact.mobile} onChange={set(setContact, 'mobile')} error={errors.mobile} hint="We send your collection OTP by SMS." required />
            </div>
          </Step>

          <Step n={2} title="Delivery or Retail Point collection">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md mb-lg" role="radiogroup" aria-label="Fulfilment method">
              {[
                { value: 'retail-point', icon: 'storefront', title: 'Retail Point collection', text: `Lower fee · ${settings.retailPointHoldDays}-day hold`, disabled: !totals.rpAllowed },
                { value: 'home', icon: 'local_shipping', title: 'Home delivery', text: `Free over ${formatRand(settings.freeDeliveryThreshold)} · 2–4 working days` },
              ].map((o) => (
                <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-lg cursor-pointer transition-colors duration-state-change', totals.method === o.value ? 'border-primary bg-muted' : 'border-border hover:border-primary', o.disabled && 'opacity-50 cursor-not-allowed')}>
                  <input type="radio" name="method" value={o.value} checked={totals.method === o.value} disabled={o.disabled} onChange={() => setMethod(o.value)} className="mt-1 text-primary focus:ring-primary" />
                  <span>
                    <span className="flex items-center gap-xs font-body text-body-medium text-on-surface"><Icon name={o.icon} className="text-title-md text-primary" />{o.title}</span>
                    <span className="block font-body text-body-sm text-logo-slate">{o.text}</span>
                  </span>
                </label>
              ))}
            </div>

            {totals.method === 'retail-point' ? (
              <div className="animate-fade-in space-y-sm">
                <p className="font-navigation text-navigation text-on-surface">Choose your Retail Point</p>
                <ul className="max-h-72 overflow-y-auto overscroll-contain divide-y divide-border rounded-md border border-border">
                  {(points ?? []).map((p) => (
                    <li key={p.id}>
                      <label className={cx('flex items-start gap-md px-lg py-md cursor-pointer', rpId === p.id ? 'bg-muted' : 'hover:bg-muted/60')}>
                        <input type="radio" name="rp" value={p.id} checked={rpId === p.id} onChange={() => setRpId(p.id)} className="mt-1 text-primary focus:ring-primary" />
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center justify-between gap-md">
                            <span className="font-body text-body-medium text-on-surface">{p.name}</span>
                            <span className="font-label text-label text-logo-slate tabular-nums shrink-0">{p.distanceKm} km</span>
                          </span>
                          <span className="block font-body text-body-sm text-logo-slate">{p.address}</span>
                          <span className="block font-label text-label text-primary mt-xs">{p.readyIn} · {p.hours}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="font-label text-label text-logo-slate">You&apos;ll get an SMS with a one-time PIN when your parcel is ready. Show it at the counter to collect.</p>
              </div>
            ) : (
              <div className="animate-fade-in grid grid-cols-1 sm:grid-cols-2 gap-lg">
                <Field className="sm:col-span-2" label="Recipient name" autoComplete="name" value={address.recipient} onChange={set(setAddress, 'recipient')} error={errors.recipient} required />
                <Field className="sm:col-span-2" label="Street address" autoComplete="address-line1" value={address.line1} onChange={set(setAddress, 'line1')} error={errors.line1} required />
                <Field className="sm:col-span-2" label="Complex, unit or building (optional)" autoComplete="address-line2" value={address.line2} onChange={set(setAddress, 'line2')} />
                <Field label="Suburb" value={address.suburb} onChange={set(setAddress, 'suburb')} error={errors.suburb} required />
                <Field label="City or town" autoComplete="address-level2" value={address.city} onChange={set(setAddress, 'city')} error={errors.city} required />
                <Field as="select" label="Province" value={address.province} onChange={set(setAddress, 'province')}>
                  {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                </Field>
                <Field label="Postal code" inputMode="numeric" autoComplete="postal-code" maxLength={4} value={address.postalCode} onChange={set(setAddress, 'postalCode')} error={errors.postalCode} required />
              </div>
            )}
          </Step>

          <Step n={3} title="Payment">
            <div className="flex items-start gap-md rounded-md border border-primary bg-muted p-lg mb-lg">
              <Icon name="lock" className="text-title-md text-primary mt-[2px]" />
              <div>
                <p className="font-body text-body-medium text-on-surface">Pay securely with PayFast</p>
                <p className="font-body text-body-sm text-logo-slate">You&apos;ll be redirected to PayFast to pay by card, Instant EFT or Capitec Pay. Martify never sees your card details.</p>
              </div>
            </div>
            {user?.walletBalance > 0 && (
              <Checkbox
                label={`Use my Martify Wallet credit (${formatRand(user.walletBalance)} available)`}
                description="Wallet credit is used first; PayFast covers the rest."
                checked={useWallet}
                onChange={(e) => setUseWallet(e.target.checked)}
              />
            )}
            <div className="mt-md pt-md border-t border-border space-y-sm">
              <Checkbox
                label={<>I accept the <Link to="/terms" target="_blank" className="text-primary underline">Terms and Conditions</Link> and <Link to="/returns-policy" target="_blank" className="text-primary underline">Returns Policy</Link>.</>}
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                aria-invalid={errors.terms ? 'true' : undefined}
              />
              {errors.terms && <p className="font-label text-label text-error">{errors.terms}</p>}
              <p className="font-label text-label text-logo-slate">
                Cooling-off: you may cancel or return change-of-mind purchases within {settings.changeOfMindReturnDays} days of delivery (Consumer Protection Act and ECTA).
              </p>
              {import.meta.env.DEV && (
                <Checkbox label="Demo: simulate a failed PayFast payment" description="Only visible in development." checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} />
              )}
            </div>
          </Step>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-[148px] bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg" aria-label="Order summary">
          <h2 className="font-title text-title-md text-on-surface">Order Summary</h2>
          <ul className="divide-y divide-border">
            {totals.hydrated.map((l) => (
              <li key={l.key} className="flex items-center gap-md py-sm">
                <img src={l.product.images[0]} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-body text-body-sm text-on-surface truncate">{l.product.name}</p>
                  <p className="font-label text-label text-logo-slate">Qty {l.qty}{l.variant && ` · ${l.variant}`}</p>
                </div>
                <span className="font-body text-body-sm tabular-nums">{formatRand(l.product.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <CouponForm />
          <OrderSummary totals={totals} />
          <Button type="submit" block size="lg" icon="lock" loading={placing}>
            {placing ? 'Redirecting to PayFast…' : `Pay ${formatRand(totals.total)}`}
          </Button>
          <p className="text-center font-label text-label text-logo-slate">Encrypted payment · Covered by the Martify Buyer Guarantee</p>
        </aside>
      </form>
    </main>
  );
}
