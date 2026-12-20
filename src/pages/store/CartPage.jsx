import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import CartLine from '../../components/ecommerce/CartLine';
import OrderSummary from '../../components/ecommerce/OrderSummary';
import CouponForm from '../../components/ecommerce/CouponForm';
import FreeDeliveryMeter from '../../components/ecommerce/FreeDeliveryMeter';
import { useCart } from '../../context/CartContext';
import { formatRand, plural } from '../../utils/format';

/** Groups cart lines into the parcels (vendor + fulfilment) they become at checkout. */
function groupParcels(items) {
  const map = new Map();
  for (const it of items) {
    const k = `${it.vendorId}:${it.fulfilment}`;
    if (!map.has(k)) map.set(k, { key: k, vendorName: it.vendorName, fulfilment: it.fulfilment, lines: [] });
    map.get(k).lines.push(it);
  }
  return [...map.values()];
}

/** Cart. Items are grouped by parcel because each vendor becomes its own sub-order at checkout. */
export default function CartPage() {
  usePageTitle('Cart');
  const { totals, loading, error, refresh, method, setMethod, isCustomer } = useCart();
  const groups = groupParcels(totals.items);

  if (loading && totals.items.length === 0) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl space-y-lg" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </main>
    );
  }

  if (error && totals.items.length === 0) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="cloud_off" title="We could not load your cart" action={<Button onClick={refresh}>Try again</Button>}>{error}</EmptyState>
      </main>
    );
  }

  if (!totals.items.length) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="shopping_bag" title="Your cart is empty" action={<Button to="/shop">Start shopping</Button>}>
          Find something you love in Today&apos;s Deals or browse by category.
        </EmptyState>
      </main>
    );
  }

  const rpAllowed = totals.deliveryOptions.retailPoint.available;
  const checkoutTo = isCustomer ? '/checkout' : '/login';
  const missingOptions = totals.items.filter((l) => l.needsOption);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl lg:mb-2xl">Your Cart ({plural(totals.itemCount, 'item')})</h1>
      {error && <p role="alert" className="mb-lg rounded-md bg-error-container px-lg py-sm font-body text-body-sm text-on-error-container">{error} <button type="button" className="underline" onClick={refresh}>Try again</button></p>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <section className="lg:col-span-8 space-y-lg" aria-label="Cart items">
          <FreeDeliveryMeter totals={totals} />
          {groups.map((g) => (
            <div key={g.key} className="bg-surface border border-border rounded-md px-lg sm:px-xl">
              <div className="flex flex-wrap items-center justify-between gap-sm py-md border-b border-border">
                <p className="flex items-center gap-sm font-navigation text-navigation text-on-surface">
                  <Icon name="storefront" className="text-title-md text-primary" />
                  Sold by {g.vendorName}
                </p>
                <span className="font-label text-label text-logo-slate">{g.fulfilment === 'warehouse' ? 'Ships from Martify warehouse' : 'Ships from vendor'}</span>
              </div>
              <ul className="divide-y divide-border">
                {g.lines.map((line) => <CartLine key={line.key} line={line} />)}
              </ul>
            </div>
          ))}
          {groups.length > 1 && (
            <p className="flex items-start gap-sm font-body text-body-sm text-logo-slate">
              <Icon name="info" className="text-title-md text-primary" />
              Your order has {groups.length} parcels. You pay once; each parcel gets its own tracking number.
            </p>
          )}
        </section>

        <aside className="lg:col-span-4 lg:sticky lg:top-[148px] bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg" aria-label="Order summary">
          <h2 className="font-title text-title-md text-on-surface">Order Summary</h2>
          <fieldset>
            <legend className="font-label text-label text-logo-slate mb-sm">How would you like to receive it?</legend>
            <div className="grid grid-cols-2 gap-sm">
              {[
                { value: 'RETAIL_POINT', label: 'Retail Point', icon: 'storefront', fee: totals.deliveryOptions.retailPoint.fee, disabled: !rpAllowed },
                { value: 'HOME_DELIVERY', label: 'Home delivery', icon: 'local_shipping', fee: totals.deliveryOptions.homeDelivery.fee },
              ].map((o) => (
                <label key={o.value} className={`flex flex-col items-center gap-xs rounded-md border p-sm text-center cursor-pointer transition-colors duration-state-change ${method === o.value ? 'border-primary bg-muted text-primary' : 'border-border hover:border-primary'} ${o.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <input type="radio" name="method" className="sr-only" value={o.value} checked={method === o.value} disabled={o.disabled} onChange={() => setMethod(o.value)} />
                  <Icon name={o.icon} className="text-title-md" />
                  <span className="font-label text-label">{o.label}</span>
                  <span className="font-label text-label tabular-nums text-logo-slate">{o.disabled ? 'Not available' : o.fee === 0 ? 'Free' : formatRand(o.fee)}</span>
                </label>
              ))}
            </div>
            {!rpAllowed && <p className="mt-xs font-label text-label text-logo-slate">A parcel is over {totals.deliveryOptions.retailPoint.maxParcelKg} kg, so this order can only be delivered to your home.</p>}
          </fieldset>
          <CouponForm />
          <OrderSummary totals={totals} />
          {missingOptions.length > 0 && <p role="alert" className="font-label text-label text-error">Choose an option for {missingOptions.map((l) => `“${l.name}”`).join(', ')} before you check out.</p>}
          {totals.problems.length > 0 && missingOptions.length === 0 && <p role="alert" className="font-label text-label text-error">Fix the items marked above to continue.</p>}
          <Button to={checkoutTo} state={isCustomer ? undefined : { from: '/checkout' }} block size="lg" icon="lock" disabled={missingOptions.length > 0 || (!totals.canCheckout && isCustomer)}>{isCustomer ? 'Proceed to checkout' : 'Sign in to check out'}</Button>
          <p className="text-center font-label text-label text-logo-slate">Secure payment with PayFast · Card, Instant EFT or Capitec Pay</p>
        </aside>
      </div>
    </main>
  );
}
