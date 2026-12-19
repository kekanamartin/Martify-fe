import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import OrderShipments from '../../components/ecommerce/OrderShipments';
import { trackOrder } from '../../services/apiStubs';
import { retailPointById } from '../../data/mockRetailPoints';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';

/** Public order tracking (no login): order number + email or mobile (Stitch "Track Order"). */
export default function TrackOrderPage() {
  usePageTitle('Track Order');
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [orderId, setOrderId] = useState(params.get('order') ?? '');
  const [contact, setContact] = useState(params.get('order') ? user?.email ?? '' : '');
  const [state, setState] = useState({ loading: false, error: '', order: null });

  const lookup = async (e) => {
    e?.preventDefault();
    if (!orderId.trim() || !contact.trim()) {
      setState({ loading: false, error: 'Enter your order number and the email or mobile you used.', order: null });
      return;
    }
    setState({ loading: true, error: '', order: null });
    try {
      setState({ loading: false, error: '', order: await trackOrder(orderId, contact) });
    } catch (err) {
      setState({ loading: false, error: err.message, order: null });
    }
  };

  // Auto-run when arriving from the order confirmation link.
  useEffect(() => {
    if (params.get('order') && contact) lookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { order } = state;
  const rp = order?.retailPointId && retailPointById[order.retailPointId];
  const input = 'w-full rounded-full border border-border bg-surface px-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0';

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="text-center mb-2xl">
        <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-sm">Track Your Order</h1>
        <p className="font-body text-body text-logo-slate">No account needed. Enter your Martify order number and the email or mobile number you used at checkout.</p>
      </div>

      {/* Lookup Form */}
      <form onSubmit={lookup} noValidate className="bg-muted/50 border border-border rounded-md p-lg sm:p-xl mb-2xl grid grid-cols-1 sm:grid-cols-12 gap-md items-end">
        <div className="sm:col-span-5">
          <label htmlFor="order-ref" className="block font-label text-label text-on-surface mb-xs">Order or tracking number</label>
          <input id="order-ref" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="e.g. MTF-89451" autoComplete="off" className={`${input} uppercase placeholder:normal-case`} />
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="order-email" className="block font-label text-label text-on-surface mb-xs">Email or mobile number</label>
          <input id="order-email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.co.za" autoComplete="email" className={input} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" block loading={state.loading}>Track</Button>
        </div>
        <p className="sm:col-span-12 font-label text-label text-logo-slate">Demo: try MTF-89451 with any email.</p>
      </form>

      <div aria-live="polite">
        {state.loading && <div className="space-y-md"><Skeleton className="h-24 w-full" /><Skeleton className="h-48 w-full" /></div>}
        {state.error && (
          <div role="alert" className="flex items-start gap-md rounded-md border border-error/30 bg-[#FDECEC] p-lg font-body text-body-sm text-error animate-fade-in">
            <Icon name="error" className="text-title-md" />{state.error}
          </div>
        )}
        {order && (
          <div className="space-y-lg animate-rise-in">
            <section className="border border-border rounded-md bg-surface p-lg sm:p-xl flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <div>
                <h2 className="font-title text-title-md text-on-surface tabular-nums">Order #{order.id}</h2>
                <p className="font-body text-body-sm text-logo-slate">Placed {formatDate(order.placedAt)} · {order.subOrders.length} shipment{order.subOrders.length > 1 ? 's' : ''}</p>
              </div>
              {rp ? (
                <p className="flex items-start gap-sm font-body text-body-sm text-on-surface sm:text-right">
                  <Icon name="storefront" className="text-title-md text-primary" />
                  <span>Collect at <strong className="font-medium">{rp.name}</strong><br /><span className="text-logo-slate">{rp.hours}</span></span>
                </p>
              ) : (
                <p className="flex items-center gap-sm font-body text-body-sm text-on-surface"><Icon name="local_shipping" className="text-title-md text-primary" />Home delivery</p>
              )}
            </section>
            <OrderShipments order={order} />
          </div>
        )}
      </div>
    </main>
  );
}
