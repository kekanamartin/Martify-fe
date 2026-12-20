import PropTypes from 'prop-types';
import Drawer from '../ui/Drawer';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Skeleton from '../ui/Skeleton';
import CartLine from './CartLine';
import FreeDeliveryMeter from './FreeDeliveryMeter';
import { useCart } from '../../context/CartContext';
import { formatRand, plural } from '../../utils/format';

/** Slide-in mini cart opened from the header cart icon and after "Add to cart". */
export default function CartDrawer({ open, onClose }) {
  const { totals, loading, error, refresh } = useCart();
  const empty = totals.items.length === 0;
  const first = loading && empty;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Your cart (${plural(totals.itemCount, 'item')})`}
      footer={
        !empty && (
          <div className="space-y-md">
            <div className="flex items-center justify-between font-body text-body text-on-surface">
              <span>Subtotal</span>
              <span className="font-title text-title-md tabular-nums">{formatRand(totals.subtotal)}</span>
            </div>
            <p className="font-label text-label text-logo-slate">Delivery and discounts are calculated at checkout. Prices include VAT where applicable.</p>
            <div className="grid grid-cols-2 gap-sm">
              <Button variant="secondary" to="/cart" onClick={onClose}>View cart</Button>
              <Button to="/checkout" onClick={onClose}>Checkout</Button>
            </div>
          </div>
        )
      }
    >
      {first ? (
        <div className="p-xl space-y-md" aria-busy="true"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>
      ) : error && empty ? (
        <div className="p-xl">
          <EmptyState icon="cloud_off" title="We could not load your cart" action={<Button onClick={refresh}>Try again</Button>}>{error}</EmptyState>
        </div>
      ) : empty ? (
        <div className="p-xl">
          <EmptyState icon="shopping_bag" title="Your cart is empty" action={<Button to="/shop" onClick={onClose}>Start shopping</Button>}>
            Browse Today&apos;s Deals or shop by category to fill it up.
          </EmptyState>
        </div>
      ) : (
        <div className="px-xl pt-lg">
          <FreeDeliveryMeter totals={totals} />
          <ul className="divide-y divide-border">
            {totals.items.map((line) => <CartLine key={line.key} line={line} compact onNavigate={onClose} />)}
          </ul>
        </div>
      )}
    </Drawer>
  );
}

CartDrawer.propTypes = { open: PropTypes.bool.isRequired, onClose: PropTypes.func.isRequired };
