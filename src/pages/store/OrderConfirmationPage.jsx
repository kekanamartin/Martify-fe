import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import OrderParcels from '../../components/ecommerce/OrderParcels';
import { shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { formatRand, formatDeduction } from '../../utils/format';

/** Order confirmation: shows the order exactly as the server has it. */
export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { user, ready } = useAuth();
  const { data: order, loading, error, reload } = useAsync(() => (user ? shopApi.order(orderId) : Promise.resolve(null)), [orderId, user?.id]);
  usePageTitle('Order confirmation');

  if (ready && !user) {
    return <main className="flex-1 max-w-3xl w-full mx-auto px-lg sm:px-xl py-2xl"><EmptyState icon="lock" title="Sign in to see this order" action={<Button to="/login" state={{ from: `/order-confirmation/${orderId}` }}>Sign in</Button>} /></main>;
  }
  if (error) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-lg sm:px-xl py-2xl">
        {error.status === 404
          ? <EmptyState icon="receipt_long" title="Order not found" action={<Button to="/track-order">Track an order</Button>}>We could not find this order on your account.</EmptyState>
          : <EmptyState icon="cloud_off" title="We could not load this order" action={<Button onClick={reload}>Try again</Button>}>{error.message}</EmptyState>}
      </main>
    );
  }

  const paid = order && ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(order.paymentState);
  const rp = order?.retailPoint;
  const addr = order?.shippingAddress;

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      {loading || !order ? (
        <div className="space-y-lg" aria-busy="true"><Skeleton className="h-16 w-16 rounded-full mx-auto" /><Skeleton className="h-10 w-2/3 mx-auto" /><Skeleton className="h-48 w-full" /></div>
      ) : (
        <div className="space-y-xl animate-rise-in">
          <div className="text-center">
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted text-primary mb-lg"><Icon name={paid ? 'task_alt' : 'hourglass_top'} className="text-section-display" /></span>
            <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-sm">{paid ? `Thank you, ${user.firstName}` : 'Order not paid yet'}</h1>
            {paid ? (
              <p className="font-body text-body text-logo-slate">Order <strong className="text-on-surface">{order.orderNumber}</strong> is confirmed. We sent your receipt to <strong className="text-on-surface">{order.email}</strong>.</p>
            ) : (
              <p className="font-body text-body text-logo-slate">Order <strong className="text-on-surface">{order.orderNumber}</strong> is {order.paymentState === 'FAILED' ? 'not paid: the payment failed' : 'waiting for payment'}.{' '}
                {order.canPay && <Button to={`/payment/result?order=${order.orderNumber}`} size="sm" variant="secondary">See payment status</Button>}</p>
            )}
          </div>

          {rp ? (
            <section className="rounded-md bg-primary text-on-primary p-xl">
              <p className="font-label text-label opacity-80 mb-xs">Collection point</p>
              <p className="font-title text-title-md">{rp.name}</p>
              <p className="font-body text-body-sm opacity-90">{rp.address}, {rp.city}</p>
              {rp.openingHours && <p className="font-label text-label mt-sm opacity-90">{rp.openingHours}</p>}
            </section>
          ) : addr && (
            <section className="rounded-md bg-muted p-xl flex items-start gap-md">
              <Icon name="local_shipping" className="text-section-display text-primary" />
              <div>
                <p className="font-title text-title-md text-on-surface">Home delivery</p>
                <p className="font-body text-body-sm text-logo-slate">{addr.recipient}, {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.suburb ? `${addr.suburb}, ` : ''}{addr.city}, {addr.province} {addr.postalCode}</p>
              </div>
            </section>
          )}

          <OrderParcels order={order} />

          <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
            <dl className="font-body text-body-sm space-y-xs">
              <div className="flex justify-between"><dt className="text-logo-slate">Subtotal</dt><dd className="tabular-nums">{formatRand(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="tabular-nums">{formatDeduction(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-logo-slate">{order.deliveryMethod === 'RETAIL_POINT' ? 'Retail Point collection' : 'Home delivery'}</dt><dd className="tabular-nums">{order.deliveryFee ? formatRand(order.deliveryFee) : 'Free'}</dd></div>
              {order.vatIncluded > 0 && <div className="flex justify-between"><dt className="text-logo-slate">VAT included</dt><dd className="tabular-nums">{formatRand(order.vatIncluded)}</dd></div>}
              <div className="flex justify-between pt-md border-t border-border font-title text-title-md"><dt>{paid ? 'Total paid' : 'Total'}</dt><dd className="tabular-nums">{formatRand(order.total)}</dd></div>
            </dl>
          </section>

          <div className="flex flex-col sm:flex-row gap-sm justify-center">
            <Button to={`/account/orders/${order.orderNumber}`} icon="local_shipping">View order and tracking</Button>
            <Button variant="secondary" to="/">Return to home</Button>
          </div>
        </div>
      )}
    </main>
  );
}
