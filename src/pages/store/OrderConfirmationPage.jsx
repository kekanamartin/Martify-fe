import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getOrder } from '../../services/apiStubs';
import { retailPointById } from '../../data/mockRetailPoints';
import { vendorById } from '../../data/mockVendors';
import { useAuth } from '../../context/AuthContext';
import { formatRand } from '../../utils/format';

/** Order confirmation (Stitch "Order Confirmation") with collection PIN and per-vendor shipments. */
export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const { data: order, loading, error } = useAsync(() => getOrder(orderId), [orderId]);
  usePageTitle('Order confirmed');

  if (error) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="receipt_long" title="Order not found" action={<Button to="/track-order">Track an order</Button>} />
      </main>
    );
  }

  const rp = order?.retailPointId && order.collectionOtp && retailPointById[order.retailPointId];

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      {loading || !order ? (
        <div className="space-y-lg"><Skeleton className="h-16 w-16 rounded-full mx-auto" /><Skeleton className="h-10 w-2/3 mx-auto" /><Skeleton className="h-48 w-full" /></div>
      ) : (
        <div className="space-y-xl animate-rise-in">
          <div className="text-center">
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted text-primary mb-lg"><Icon name="task_alt" className="text-section-display" /></span>
            <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-sm">Thank you{user ? `, ${user.firstName}` : ''}</h1>
            <p className="font-body text-body text-logo-slate">
              Order <strong className="text-on-surface">#{order.id}</strong> is confirmed. We sent your receipt and tracking link to <strong className="text-on-surface">{order.contact?.email ?? user?.email}</strong>.
            </p>
          </div>

          {rp ? (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-lg rounded-md bg-primary text-on-primary p-xl">
              <div>
                <p className="font-label text-label opacity-80 mb-xs">Collection point</p>
                <p className="font-title text-title-md">{rp.name}</p>
                <p className="font-body text-body-sm opacity-90">{rp.address}</p>
                <p className="font-label text-label mt-sm opacity-90">{rp.readyIn} · held for 7 days</p>
              </div>
              <div className="sm:text-right">
                <p className="font-label text-label opacity-80 mb-xs">Your collection PIN</p>
                <p className="font-display text-hero-display tabular-nums tracking-[0.1em]">{order.collectionOtp.replace(/(\d{3})(\d{3})/, '$1-$2')}</p>
                <p className="font-label text-label opacity-80">We&apos;ll also SMS this when your parcel is ready</p>
              </div>
            </section>
          ) : (
            <section className="rounded-md bg-muted p-xl flex items-start gap-md">
              <Icon name="local_shipping" className="text-section-display text-primary" />
              <div>
                <p className="font-title text-title-md text-on-surface">Home delivery</p>
                <p className="font-body text-body-sm text-logo-slate">{order.address ? `${order.address.line1}, ${order.address.suburb}, ${order.address.city}` : 'To your saved address'} · 2–4 working days</p>
              </div>
            </section>
          )}

          <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
            <h2 className="font-title text-title-md text-on-surface mb-md">Items ordered</h2>
            {order.subOrders.map((s) => (
              <div key={s.id} className="border-t border-border first:border-0 py-md">
                <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
                  <p className="font-navigation text-navigation text-on-surface">{vendorById[s.vendorId]?.name}</p>
                  <Badge tone="info" size="sm">Tracking {s.tracking}</Badge>
                </div>
                <ul className="space-y-xs">
                  {s.items.map((it) => (
                    <li key={it.productId + it.variant} className="flex justify-between gap-md font-body text-body-sm">
                      <span className="text-on-surface">{it.name} <span className="text-logo-slate">· Qty {it.qty}{it.variant && ` · ${it.variant}`}</span></span>
                      <span className="tabular-nums">{formatRand(it.price * it.qty)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex justify-between pt-md border-t border-border font-title text-title-md">
              <span>Total paid</span>
              <span className="tabular-nums">{formatRand(order.totals.total)}</span>
            </div>
          </section>

          <div className="flex flex-col sm:flex-row gap-sm justify-center">
            <Button to={`/track-order?order=${order.id}`} icon="local_shipping">Track order status</Button>
            <Button variant="secondary" to="/">Return to home</Button>
          </div>
        </div>
      )}
    </main>
  );
}
