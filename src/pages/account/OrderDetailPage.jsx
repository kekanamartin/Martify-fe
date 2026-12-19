import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalSidebar from '../../components/layout/PortalSidebar';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import OrderShipments from '../../components/ecommerce/OrderShipments';
import { getOrder } from '../../services/apiStubs';
import { retailPointById } from '../../data/mockRetailPoints';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand } from '../../utils/format';

/** Account › Order detail: master order, payment, totals and per-vendor shipments. */
export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { toast } = useToast();
  const { data: order, loading, error } = useAsync(() => getOrder(orderId), [orderId]);
  usePageTitle(`Order ${orderId}`);
  const rp = order?.retailPointId && retailPointById[order.retailPointId];

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <PortalSidebar className="lg:col-span-3 bg-surface border border-border rounded-lg p-lg space-y-xl" />
        <section className="lg:col-span-9 space-y-xl min-w-0">
          {error ? (
            <EmptyState icon="receipt_long" title="Order not found" action={<Button to="/account/orders">Back to My Orders</Button>} />
          ) : loading || !order ? (
            <div className="space-y-md"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-40 w-full" /></div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-md pb-lg border-b border-border">
                <div>
                  <Breadcrumbs items={[{ label: 'My Orders', to: '/account/orders' }, { label: `#${order.id}` }]} />
                  <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">Order #{order.id}</h1>
                  <p className="font-body text-body-sm text-logo-slate">Placed {formatDateTime(order.placedAt)} · {order.payment.method}</p>
                </div>
                <div className="flex flex-wrap gap-sm">
                  <Button variant="secondary" size="sm" icon="download" onClick={() => toast('Invoice download will be available once the backend is connected.', { tone: 'info' })}>Invoice</Button>
                  <Button variant="secondary" size="sm" icon="assignment_return" to="/account/returns/new">Return items</Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                <div className="rounded-md bg-muted p-lg">
                  <p className="font-label text-label text-logo-slate mb-xs">{rp ? 'Collection point' : 'Delivery address'}</p>
                  {rp ? (
                    <>
                      <p className="font-title text-body-medium text-on-surface">{rp.name}</p>
                      <p className="font-body text-body-sm text-logo-slate">{rp.address}</p>
                      <p className="font-label text-label text-primary mt-xs">{rp.hours}</p>
                      {order.collectionOtp && <p className="mt-sm font-body text-body-sm">Collection PIN: <strong className="tabular-nums tracking-wider">{order.collectionOtp}</strong></p>}
                    </>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface">{order.address ? [order.address.recipient, order.address.line1, order.address.suburb, order.address.city, order.address.postalCode].filter(Boolean).join(', ') : 'Saved address'}</p>
                  )}
                </div>
                <dl className="rounded-md border border-border p-lg font-body text-body-sm space-y-xs">
                  <div className="flex justify-between"><dt className="text-logo-slate">Subtotal</dt><dd className="tabular-nums">{formatRand(order.totals.subtotal)}</dd></div>
                  {order.totals.discount > 0 && <div className="flex justify-between text-tertiary"><dt>Discount</dt><dd className="tabular-nums">-{formatRand(order.totals.discount)}</dd></div>}
                  <div className="flex justify-between"><dt className="text-logo-slate">Delivery</dt><dd className="tabular-nums">{order.totals.delivery ? formatRand(order.totals.delivery) : 'Free'}</dd></div>
                  {order.totals.wallet > 0 && <div className="flex justify-between"><dt className="text-logo-slate">Wallet credit</dt><dd className="tabular-nums">-{formatRand(order.totals.wallet)}</dd></div>}
                  <div className="flex justify-between pt-xs border-t border-border font-title text-body-medium"><dt>Total paid</dt><dd className="tabular-nums">{formatRand(order.totals.total)}</dd></div>
                  <p className="flex items-center gap-xs font-label text-label text-logo-slate pt-xs"><Icon name="verified" className="text-body text-primary" />{order.payment.status} · Ref {order.payment.reference}</p>
                </dl>
              </div>

              <OrderShipments order={order} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
