import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Checkbox from '../../components/ui/Checkbox';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import OrderSummary from '../../components/ecommerce/OrderSummary';
import CouponForm from '../../components/ecommerce/CouponForm';
import AddressForm from '../../components/ecommerce/AddressForm';
import { redirectToPayFast, shopApi } from '../../services/shopApi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cx, formatRand, plural } from '../../utils/format';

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
 * Checkout: delivery address or Retail Point, order summary from the server, Terms and
 * cooling-off notice, then the PayFast redirect. The server prices the order again when it is placed.
 * One checkout creates one master order split into vendor sub-orders.
 */
export default function CheckoutPage() {
  usePageTitle('Checkout');
  const { toast } = useToast();
  const { user, ready } = useAuth();
  const cart = useCart();
  const { method, setMethod, couponCode, totals: cartTotals, loading: cartLoading, isCustomer, refresh } = cart;

  const { data: addressData, loading: addrLoading, error: addrError, reload: reloadAddresses } = useAsync(() => shopApi.addresses(), []);
  const [rpQuery, setRpQuery] = useState('');
  const { data: rpData, loading: rpLoading, error: rpError, reload: reloadRps } = useAsync(() => shopApi.retailPoints({ q: rpQuery.trim() || undefined }), [rpQuery]);

  const [addressId, setAddressId] = useState(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [retailPointId, setRetailPointId] = useState(null);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const navigate = useNavigate();
  const [useWallet, setUseWallet] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);

  const addresses = addressData?.items ?? [];
  const retailPoints = rpData?.items ?? [];

  // Pre-select the default address once the list arrives.
  useEffect(() => {
    if (addressId || addresses.length === 0) return;
    setAddressId((addresses.find((a) => a.isDefault) ?? addresses[0]).id);
  }, [addresses, addressId]);

  // Ask the server for the final totals whenever the choices change.
  useEffect(() => {
    if (!isCustomer || cartTotals.items.length === 0) return undefined;
    let cancelled = false;
    setQuoting(true);
    shopApi
      .quote({
        deliveryMethod: method,
        addressId: method === 'HOME_DELIVERY' ? addressId ?? undefined : undefined,
        retailPointId: method === 'RETAIL_POINT' ? retailPointId ?? undefined : undefined,
        couponCode: couponCode ?? undefined,
      })
      .then((q) => { if (!cancelled) { setQuote(q); setQuoteError(''); } })
      .catch((err) => { if (!cancelled) setQuoteError(err.message); })
      .finally(() => { if (!cancelled) setQuoting(false); });
    return () => { cancelled = true; };
  }, [isCustomer, method, addressId, retailPointId, couponCode, cartTotals.items.length, cartTotals.subtotal]);

  if (ready && !user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  if (ready && !isCustomer) return <Navigate to="/cart" replace />;
  if (cartLoading && cartTotals.items.length === 0) {
    return <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl space-y-lg" aria-busy="true"><Skeleton className="h-10 w-48" /><Skeleton className="h-64 w-full" /></main>;
  }
  if (!placing && cartTotals.items.length === 0) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="shopping_bag" title="Your cart is empty" action={<Button to="/shop">Start shopping</Button>}>Add something to your cart before you check out.</EmptyState>
      </main>
    );
  }

  const totals = { ...(quote ?? cartTotals), itemCount: cartTotals.itemCount };
  const rpOk = totals.deliveryOptions.retailPoint.available;
  const wallet = quote?.wallet;
  const walletUse = useWallet && wallet && wallet.usable > 0 ? wallet.usable : 0;
  const toPay = Math.max(0, Math.round(((totals.total ?? 0) - walletUse) * 100) / 100);

  const validate = () => {
    const e = {};
    if (method === 'HOME_DELIVERY' && !addressId) e.address = 'Choose or add a delivery address.';
    if (method === 'RETAIL_POINT' && !retailPointId) e.retailPoint = 'Choose a Retail Point.';
    if (!acceptTerms) e.terms = 'Please accept the Terms and Conditions to continue.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = async (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast('Please check the highlighted fields.', { tone: 'error' });
      return;
    }
    setPlacing(true);
    try {
      const res = await shopApi.checkout({
        deliveryMethod: method,
        addressId: method === 'HOME_DELIVERY' ? addressId : undefined,
        retailPointId: method === 'RETAIL_POINT' ? retailPointId : undefined,
        couponCode: couponCode ?? undefined,
        walletAmount: walletUse > 0 ? walletUse : undefined,
        acceptTerms: true,
      });
      // The coupon is used up by this order, so it leaves the cart now. The cart items stay until the payment is confirmed.
      cart.removeCoupon();
      // The wallet covered the whole order: it is already paid. Otherwise go to PayFast now.
      if (!res.redirect) { cart.refresh?.(); navigate(`/payment/result?order=${encodeURIComponent(res.order.orderNumber)}&outcome=return`); return; }
      redirectToPayFast(res.redirect);
    } catch (err) {
      setPlacing(false);
      if (err.status === 409) {
        setQuoteError(err.message);
        refresh();
      }
      if (err.fields && Object.keys(err.fields).length) setErrors((e) => ({ ...e, ...err.fields }));
      toast(err.message, { tone: 'error' });
    }
  };

  const blocked = quoting || !totals.canCheckout;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="flex flex-wrap items-center justify-between gap-md mb-xl lg:mb-2xl">
        <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">Checkout</h1>
        <Link to="/cart" className="inline-flex items-center gap-xs font-navigation text-navigation text-primary hover:underline"><Icon name="arrow_back" className="text-body" />Back to cart</Link>
      </div>

      <form onSubmit={pay} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <div className="lg:col-span-7 space-y-lg">
          <Step n={1} title="Delivery or Retail Point collection" done={method === 'HOME_DELIVERY' ? Boolean(addressId) : Boolean(retailPointId)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md mb-lg" role="radiogroup" aria-label="Fulfilment method">
              {[
                { value: 'RETAIL_POINT', icon: 'storefront', title: 'Retail Point collection', fee: totals.deliveryOptions.retailPoint.fee, text: 'Collect from a Martify Retail Point', disabled: !rpOk },
                { value: 'HOME_DELIVERY', icon: 'local_shipping', title: 'Home delivery', fee: totals.deliveryOptions.homeDelivery.fee, text: 'Delivered to your address' },
              ].map((o) => (
                <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-lg cursor-pointer transition-colors duration-state-change', method === o.value ? 'border-primary bg-muted' : 'border-border hover:border-primary', o.disabled && 'opacity-50 cursor-not-allowed')}>
                  <input type="radio" name="method" value={o.value} checked={method === o.value} disabled={o.disabled} onChange={() => setMethod(o.value)} className="mt-1 text-primary focus:ring-primary" />
                  <span>
                    <span className="flex items-center gap-xs font-body text-body-medium text-on-surface"><Icon name={o.icon} className="text-title-md text-primary" />{o.title}</span>
                    <span className="block font-body text-body-sm text-logo-slate">{o.disabled ? `A parcel is over ${totals.deliveryOptions.retailPoint.maxParcelKg} kg` : `${o.text} · ${o.fee === 0 ? 'Free' : formatRand(o.fee)}`}</span>
                  </span>
                </label>
              ))}
            </div>

            {method === 'RETAIL_POINT' ? (
              <div className="animate-fade-in space-y-sm">
                <Field label="Find a Retail Point" placeholder="Name, suburb, city or postal code" value={rpQuery} onChange={(e) => setRpQuery(e.target.value)} icon="search" />
                {rpError ? (
                  <EmptyState icon="cloud_off" title="We could not load Retail Points" action={<Button onClick={reloadRps}>Try again</Button>}>{rpError.message}</EmptyState>
                ) : rpLoading && !rpData ? (
                  <Skeleton className="h-40 w-full" />
                ) : retailPoints.length === 0 ? (
                  <EmptyState icon="storefront" title="No Retail Points found">Try another name or area.</EmptyState>
                ) : (
                  <ul className="max-h-72 overflow-y-auto overscroll-contain divide-y divide-border rounded-md border border-border">
                    {retailPoints.map((p) => (
                      <li key={p.id}>
                        <label className={cx('flex items-start gap-md px-lg py-md cursor-pointer', retailPointId === p.id ? 'bg-muted' : 'hover:bg-muted/60')}>
                          <input type="radio" name="rp" value={p.id} checked={retailPointId === p.id} onChange={() => setRetailPointId(p.id)} className="mt-1 text-primary focus:ring-primary" />
                          <span className="flex-1 min-w-0">
                            <span className="block font-body text-body-medium text-on-surface">{p.name}</span>
                            <span className="block font-body text-body-sm text-logo-slate">{p.address}, {p.suburb ? `${p.suburb}, ` : ''}{p.city}</span>
                            {p.openingHours && <span className="block font-label text-label text-primary mt-xs">{p.openingHours}</span>}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                {errors.retailPoint && <p role="alert" className="font-label text-label text-error">{errors.retailPoint}</p>}
                <p className="font-label text-label text-logo-slate">You will get a message when your parcel is ready to collect.</p>
              </div>
            ) : (
              <div className="animate-fade-in space-y-md">
                {addrError ? (
                  <EmptyState icon="cloud_off" title="We could not load your addresses" action={<Button onClick={reloadAddresses}>Try again</Button>}>{addrError.message}</EmptyState>
                ) : addrLoading && !addressData ? (
                  <Skeleton className="h-28 w-full" />
                ) : (
                  <>
                    {addresses.length === 0 && !addingAddress && <EmptyState icon="home" title="No saved addresses yet">Add the address we should deliver to.</EmptyState>}
                    <ul className="space-y-sm">
                      {addresses.map((a) => (
                        <li key={a.id}>
                          <label className={cx('flex items-start gap-md rounded-md border p-md cursor-pointer', addressId === a.id ? 'border-primary bg-muted' : 'border-border hover:border-primary')}>
                            <input type="radio" name="address" value={a.id} checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 text-primary focus:ring-primary" />
                            <span className="font-body text-body-sm text-on-surface">
                              <span className="block font-body text-body-medium">{a.label}{a.isDefault && <span className="ml-sm font-label text-label text-primary">Default</span>}</span>
                              {a.recipient} · {a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.suburb ? `${a.suburb}, ` : ''}{a.city}, {a.province} {a.postalCode}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    {addingAddress ? (
                      <div className="rounded-md border border-border p-lg">
                        <h3 className="font-title text-body-medium text-on-surface mb-md">New delivery address</h3>
                        <AddressForm
                          defaultRecipient={user ? `${user.firstName} ${user.lastName}` : ''}
                          defaultPhone={user?.mobile ?? ''}
                          onCancel={() => setAddingAddress(false)}
                          onSaved={(a) => { setAddingAddress(false); setAddressId(a.id); reloadAddresses(); toast('Address added.'); }}
                        />
                      </div>
                    ) : (
                      <Button variant="secondary" icon="add" onClick={() => setAddingAddress(true)}>Add a new address</Button>
                    )}
                  </>
                )}
                {errors.address && <p role="alert" className="font-label text-label text-error">{errors.address}</p>}
              </div>
            )}
          </Step>

          <Step n={2} title="Payment and Terms">
            {wallet && wallet.usable > 0 && (
              <label className="flex items-start gap-md rounded-md border border-border p-lg mb-lg cursor-pointer hover:border-primary">
                <input type="checkbox" checked={useWallet} onChange={(e) => setUseWallet(e.target.checked)} className="mt-1 rounded text-primary focus:ring-primary" />
                <span>
                  <span className="flex items-center gap-xs font-body text-body-medium text-on-surface"><Icon name="account_balance_wallet" className="text-title-md text-primary" />Use my Martify wallet</span>
                  <span className="block font-body text-body-sm text-logo-slate">
                    You have {formatRand(wallet.available)}. {wallet.canPayInFull ? 'It covers the whole order.' : `We use ${formatRand(wallet.usable)} and you pay the rest ${formatRand(Math.max(0, totals.total - wallet.usable))} with PayFast.`}
                  </span>
                  {useWallet && <span className="block font-label text-label text-primary mt-xs">{toPay === 0 ? 'Nothing to pay with PayFast.' : `To pay with PayFast: ${formatRand(toPay)}`}</span>}
                </span>
              </label>
            )}
            <div className={cx('flex items-start gap-md rounded-md border border-primary bg-muted p-lg mb-lg', toPay === 0 && useWallet && 'opacity-60')}>
              <Icon name="lock" className="text-title-md text-primary mt-[2px]" />
              <div>
                <p className="font-body text-body-medium text-on-surface">Pay securely with PayFast</p>
                <p className="font-body text-body-sm text-logo-slate">You will be sent to PayFast to pay by card, Instant EFT or Capitec Pay. Martify never sees your card details. Your stock is held for {totals.holdMinutes ?? 30} minutes while you pay.</p>
              </div>
            </div>
            <div className="space-y-sm">
              <Checkbox
                label={<>I accept the <Link to="/terms" target="_blank" className="text-primary underline">Terms and Conditions</Link> and <Link to="/returns-policy" target="_blank" className="text-primary underline">Returns Policy</Link>.</>}
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                aria-invalid={errors.terms || errors.acceptTerms ? 'true' : undefined}
              />
              {(errors.terms || errors.acceptTerms) && <p role="alert" className="font-label text-label text-error">{errors.terms ?? errors.acceptTerms}</p>}
              <p className="font-label text-label text-logo-slate">
                Cooling-off: you may cancel or return change-of-mind purchases within {totals.coolingOffDays ?? 7} days of delivery (Consumer Protection Act and ECTA).
              </p>
            </div>
          </Step>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-[148px] bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg" aria-label="Order summary">
          <h2 className="font-title text-title-md text-on-surface">Order Summary</h2>
          <ul className="divide-y divide-border">
            {totals.items.map((l) => (
              <li key={l.key} className="flex items-center gap-md py-sm">
                <img src={l.image} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-body text-body-sm text-on-surface truncate">{l.name}</p>
                  <p className="font-label text-label text-logo-slate">Qty {l.quantity} · {l.vendorName}</p>
                  {l.problem && <p role="alert" className="font-label text-label text-error">{l.problem}</p>}
                </div>
                <span className="font-body text-body-sm tabular-nums">{formatRand(l.lineSubtotal)}</span>
              </li>
            ))}
          </ul>
          {totals.parcels?.length > 1 && <p className="font-label text-label text-logo-slate">{plural(totals.parcels.length, 'parcel')}: one payment, a tracking number for each.</p>}
          <CouponForm />
          <OrderSummary totals={totals}>
            {walletUse > 0 && (
              <div className="space-y-sm pt-sm">
                <div className="flex items-center justify-between gap-md text-primary"><span>Martify wallet</span><span className="tabular-nums">−{formatRand(walletUse)}</span></div>
                <div className="flex items-center justify-between gap-md font-medium"><span>{toPay === 0 ? 'To pay' : 'To pay with PayFast'}</span><span className="tabular-nums">{formatRand(toPay)}</span></div>
              </div>
            )}
          </OrderSummary>
          {quoteError && <p role="alert" className="font-label text-label text-error">{quoteError}</p>}
          {totals.problems?.filter((p) => !p.productId).map((p) => <p key={p.message} role="alert" className="font-label text-label text-error">{p.message}</p>)}
          <Button type="submit" block size="lg" icon="lock" loading={placing} disabled={blocked && !placing}>
            {placing ? (toPay === 0 && walletUse > 0 ? 'Placing your order…' : 'Taking you to PayFast…') : walletUse > 0 ? (toPay === 0 ? 'Pay with wallet' : `Pay ${formatRand(toPay)} with PayFast`) : `Pay ${formatRand(totals.total)}`}
          </Button>
          <p className="text-center font-label text-label text-logo-slate">Encrypted payment · Prices include VAT where the vendor is VAT registered</p>
        </aside>
      </form>
    </main>
  );
}
