import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import Timeline from '../../components/ops/Timeline';
import { shopApi } from '../../services/shopApi';
import { statusTone } from '../../utils/status';
import { formatDate, formatDateTime } from '../../utils/format';

/** Public order tracking (no sign-in): order, parcel or tracking number plus the email used at checkout. */
export default function TrackOrderPage() {
  usePageTitle('Track Order');
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ loading: false, error: '', order: null });

  const lookup = async (e) => {
    e?.preventDefault();
    if (!orderId.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ loading: false, error: 'Enter your order number and the email address you used at checkout.', order: null });
      return;
    }
    setState({ loading: true, error: '', order: null });
    try {
      setState({ loading: false, error: '', order: await shopApi.track(orderId.trim(), email.trim()) });
    } catch (err) {
      setState({ loading: false, error: err.status === 404 ? 'We could not find an order with those details. Check the number and the email you used.' : err.message, order: null });
    }
  };

  const { order } = state;
  const input = 'w-full rounded-full border border-border bg-surface px-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0';

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="text-center mb-2xl">
        <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-sm">Track Your Order</h1>
        <p className="font-body text-body text-logo-slate">No account needed. Enter your Martify order number and the email address you used at checkout.</p>
      </div>

      <form onSubmit={lookup} noValidate className="bg-muted/50 border border-border rounded-md p-lg sm:p-xl mb-2xl grid grid-cols-1 sm:grid-cols-12 gap-md items-end">
        <div className="sm:col-span-5">
          <label htmlFor="order-ref" className="block font-label text-label text-on-surface mb-xs">Order or tracking number</label>
          <input id="order-ref" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="MTF-26-ABC123" autoComplete="off" className={`${input} uppercase placeholder:normal-case`} />
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="order-email" className="block font-label text-label text-on-surface mb-xs">Email address</label>
          <input id="order-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.co.za" autoComplete="email" className={input} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" block loading={state.loading}>Track</Button>
        </div>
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
                <h2 className="font-title text-title-md text-on-surface tabular-nums">Order {order.orderNumber}</h2>
                <p className="font-body text-body-sm text-logo-slate">Placed {formatDate(order.placedAt)} · {order.parcels.length} {order.parcels.length === 1 ? 'parcel' : 'parcels'}</p>
              </div>
              <div className="sm:text-right space-y-xs">
                <Badge tone={statusTone(order.status)}>{order.statusLabel}</Badge>
                {order.destination?.retailPoint ? (
                  <p className="flex items-start gap-sm font-body text-body-sm text-on-surface sm:justify-end">
                    <Icon name="storefront" className="text-title-md text-primary" />
                    <span>Collect at <strong className="font-medium">{order.destination.retailPoint.name}</strong><br /><span className="text-logo-slate">{order.destination.retailPoint.address}, {order.destination.retailPoint.city}</span></span>
                  </p>
                ) : (
                  <p className="flex items-center gap-sm font-body text-body-sm text-on-surface sm:justify-end"><Icon name="local_shipping" className="text-title-md text-primary" />Home delivery to {order.destination?.city}, {order.destination?.province}</p>
                )}
              </div>
            </section>
            {order.parcels.map((p) => (
              <section key={p.subOrderNumber} className="bg-surface border border-border rounded-md p-lg sm:p-xl">
                <header className="flex flex-wrap items-start justify-between gap-md pb-md mb-md border-b border-border">
                  <div>
                    <p className="font-label text-label text-logo-slate">{p.vendorName} · {p.subOrderNumber}</p>
                    <p className="font-title text-body-medium text-on-surface tabular-nums">Tracking {p.trackingNumber}</p>
                  </div>
                  <Badge tone={statusTone(p.status)}>{p.statusLabel}</Badge>
                </header>
                <ul className="space-y-xs mb-md">
                  {p.items.map((it) => <li key={it.name} className="font-body text-body-sm text-on-surface">{it.name} <span className="text-logo-slate">· Qty {it.quantity}</span></li>)}
                </ul>
                {p.status === 'READY_FOR_COLLECTION' && <p className="font-body text-body-sm text-primary mb-md">Your parcel is ready to collect. Your collection code was sent to you by email and SMS. You can also see it when you sign in to your account.</p>}
                {p.events?.length ? <Timeline events={p.events} /> : (
                  <ol className="border-l-2 border-border pl-lg space-y-sm">
                    {[...p.timeline].reverse().map((t, i) => (
                      <li key={`${t.status}-${t.at}-${i}`} className="font-body text-body-sm"><span className="text-on-surface font-medium">{t.label}</span><span className="text-logo-slate tabular-nums"> · {formatDateTime(t.at)}</span></li>
                    ))}
                  </ol>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
