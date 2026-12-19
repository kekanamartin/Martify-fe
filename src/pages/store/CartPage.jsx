import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import EmptyState from '../../components/ui/EmptyState';
import CartLine from '../../components/ecommerce/CartLine';
import OrderSummary from '../../components/ecommerce/OrderSummary';
import CouponForm from '../../components/ecommerce/CouponForm';
import FreeDeliveryMeter from '../../components/ecommerce/FreeDeliveryMeter';
import { groupByVendor } from '../../services/pricing';
import { useCart } from '../../context/CartContext';
import { plural } from '../../utils/format';

/**
 * Cart (Stitch "Cart"). Items are grouped by vendor because each vendor becomes
 * its own sub-order at checkout.
 */
export default function CartPage() {
  usePageTitle('Cart');
  const { totals, method, setMethod } = useCart();
  const groups = groupByVendor(totals.hydrated);

  if (!totals.hydrated.length) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="shopping_bag" title="Your cart is empty" action={<Button to="/shop">Start shopping</Button>}>
          Find something you love in Today&apos;s Deals or browse by category.
        </EmptyState>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl lg:mb-2xl">Your Cart ({plural(totals.itemCount, 'item')})</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <section className="lg:col-span-8 space-y-lg" aria-label="Cart items">
          <FreeDeliveryMeter remaining={totals.toFreeDelivery} />
          {groups.map((g) => (
            <div key={g.vendor.id} className="bg-surface border border-border rounded-md px-lg sm:px-xl">
              <div className="flex flex-wrap items-center justify-between gap-sm py-md border-b border-border">
                <p className="flex items-center gap-sm font-navigation text-navigation text-on-surface">
                  <Icon name="storefront" className="text-title-md text-primary" />
                  Sold by {g.vendor.name}
                </p>
                <span className="font-label text-label text-logo-slate">{g.vendor.fulfilment === 'warehouse' ? 'Ships from Martify warehouse' : 'Ships from vendor'}</span>
              </div>
              <ul className="divide-y divide-border">
                {g.lines.map((line) => <CartLine key={line.key} line={line} />)}
              </ul>
            </div>
          ))}
          {groups.length > 1 && (
            <p className="flex items-start gap-sm font-body text-body-sm text-logo-slate">
              <Icon name="info" className="text-title-md text-primary" />
              Your order has items from {groups.length} vendors. You pay once; each vendor&apos;s items get their own tracking number.
            </p>
          )}
        </section>

        <aside className="lg:col-span-4 lg:sticky lg:top-[148px] bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg" aria-label="Order summary">
          <h2 className="font-title text-title-md text-on-surface">Order Summary</h2>
          <fieldset>
            <legend className="font-label text-label text-logo-slate mb-sm">How would you like to receive it?</legend>
            <div className="grid grid-cols-2 gap-sm">
              {[
                { value: 'retail-point', label: 'Retail Point', icon: 'storefront', disabled: !totals.rpAllowed },
                { value: 'home', label: 'Home delivery', icon: 'local_shipping' },
              ].map((o) => (
                <label key={o.value} className={`flex flex-col items-center gap-xs rounded-md border p-sm text-center cursor-pointer transition-colors duration-state-change ${totals.method === o.value ? 'border-primary bg-muted text-primary' : 'border-border hover:border-primary'} ${o.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <input type="radio" name="method" className="sr-only" value={o.value} checked={method === o.value} disabled={o.disabled} onChange={() => setMethod(o.value)} />
                  <Icon name={o.icon} className="text-title-md" />
                  <span className="font-label text-label">{o.label}</span>
                </label>
              ))}
            </div>
            {!totals.rpAllowed && <p className="mt-xs font-label text-label text-logo-slate">An item is over 20 kg, so this order can only be delivered.</p>}
          </fieldset>
          <CouponForm />
          <OrderSummary totals={totals} />
          <Button to="/checkout" block size="lg" icon="lock">Proceed to checkout</Button>
          <p className="text-center font-label text-label text-logo-slate">Secure payment with PayFast · Card, Instant EFT or Capitec Pay</p>
        </aside>
      </div>
    </main>
  );
}
