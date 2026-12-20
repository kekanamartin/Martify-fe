import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import OrderParcels, { StatusHistory } from '../../components/ecommerce/OrderParcels';
import ReasonModal from '../../components/portal/ReasonModal';
import { redirectToPayFast, shopApi } from '../../services/shopApi';
import { PAYMENT_LABELS, paymentTone, statusTone } from '../../utils/status';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand } from '../../utils/format';

/** Account › Order detail: master order, payment, parcels with status history, cancel and invoice download. */
export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { toast } = useToast();
  const query = useAsync(() => shopApi.order(orderId), [orderId]);
  const [cancelTarget, setCancelTarget] = useState(null); // 'all' or a parcel
  const [busy, setBusy] = useState(false);
  usePageTitle(`Order ${orderId}`);

  const cancel = async (reason) => {
    setBusy(true);
    try {
      const body = cancelTarget === 'all' ? { reason } : { reason, parcels: [cancelTarget.id] };
      const res = await shopApi.cancelOrder(orderId, body);
      toast(res.refunds ? 'Cancelled. Your refund was sent to your original payment method.' : 'Cancelled.');
      setCancelTarget(null);
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const payAgain = async () => {
    try {
      redirectToPayFast((await shopApi.payAgain(orderId)).redirect);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const download = async (inv) => {
    try {
      await shopApi.invoicePdf(inv.id);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  return (
    <AccountPage title={`Order ${orderId}`} crumbs={[{ label: 'My Orders', to: '/account/orders' }, { label: orderId }]}>
      <AsyncState query={query}>
        {(order) => {
          const addr = order.shippingAddress;
          const rp = order.retailPoint;
          const parcelCancelCount = order.parcels.filter((p) => p.canCancel).length;
          return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-md">
                <div className="space-y-xs">
                  <p className="font-body text-body-sm text-logo-slate">Placed {formatDateTime(order.placedAt)}{order.paidAt && <> · Paid {formatDateTime(order.paidAt)}</>}</p>
                  <div className="flex flex-wrap gap-xs"><Badge tone={statusTone(order.status)}>{order.statusLabel}</Badge><Badge tone={paymentTone(order.paymentState)}>{PAYMENT_LABELS[order.paymentState]}</Badge></div>
                </div>
                <div className="flex flex-wrap gap-sm">
                  {order.canPay && <Button icon="lock" onClick={payAgain}>Pay now</Button>}
                  {order.canCancel && parcelCancelCount > 1 && <Button variant="secondary" icon="cancel" onClick={() => setCancelTarget('all')}>Cancel the whole order</Button>}
                </div>
              </div>

              {order.canPay && order.payBy && <p className="rounded-md bg-muted px-lg py-sm font-body text-body-sm text-on-surface">This order is not paid yet. Your items are held until {formatDateTime(order.payBy)}.</p>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                <div className="rounded-md bg-muted p-lg">
                  <p className="font-label text-label text-logo-slate mb-xs">{rp ? 'Collection point' : 'Delivery address'}</p>
                  {rp ? (
                    <>
                      <p className="font-title text-body-medium text-on-surface">{rp.name} <span className="text-logo-slate font-body">({rp.code})</span></p>
                      <p className="font-body text-body-sm text-logo-slate">{rp.address}, {rp.suburb ? `${rp.suburb}, ` : ''}{rp.city}</p>
                      {rp.openingHours && <p className="font-label text-label text-primary mt-xs">{rp.openingHours}</p>}
                    </>
                  ) : addr ? (
                    <p className="font-body text-body-sm text-on-surface">{addr.recipient} · {addr.phone}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.suburb ? `${addr.suburb}, ` : ''}{addr.city}, {addr.province} {addr.postalCode}</p>
                  ) : <p className="font-body text-body-sm text-logo-slate">No address on this order.</p>}
                </div>
                <dl className="rounded-md border border-border p-lg font-body text-body-sm space-y-xs">
                  <div className="flex justify-between"><dt className="text-logo-slate">Subtotal</dt><dd className="tabular-nums">{formatRand(order.subtotal)}</dd></div>
                  {order.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="tabular-nums">-{formatRand(order.discount)}</dd></div>}
                  <div className="flex justify-between"><dt className="text-logo-slate">{order.deliveryMethod === 'RETAIL_POINT' ? 'Retail Point collection' : 'Home delivery'}</dt><dd className="tabular-nums">{order.deliveryFee ? formatRand(order.deliveryFee) : 'Free'}</dd></div>
                  {order.vatIncluded > 0 && <div className="flex justify-between"><dt className="text-logo-slate">VAT included</dt><dd className="tabular-nums">{formatRand(order.vatIncluded)}</dd></div>}
                  <div className="flex justify-between pt-xs border-t border-border font-title text-body-medium"><dt>Total</dt><dd className="tabular-nums">{formatRand(order.total)}</dd></div>
                  {order.payments[0] && <p className="flex items-center gap-xs font-label text-label text-logo-slate pt-xs"><Icon name="verified" className="text-body text-primary" />{order.payments[0].status} · {order.payments[0].reference}</p>}
                </dl>
              </div>

              <OrderParcels order={order} onCancel={setCancelTarget} onInvoice={download} cancelling={busy ? cancelTarget?.id : null} reviewTo="/account/reviews" />

              {order.refunds.length > 0 && (
                <section className="bg-surface border border-border rounded-md p-lg">
                  <h2 className="font-title text-body-medium text-on-surface mb-sm">Refunds</h2>
                  <ul className="space-y-xs font-body text-body-sm">
                    {order.refunds.map((r) => <li key={r.reference} className="flex justify-between gap-md"><span>{r.reference} · {r.status.toLowerCase()} · {r.reason}</span><span className="tabular-nums">{formatRand(r.amount)}</span></li>)}
                  </ul>
                </section>
              )}

              <section className="bg-surface border border-border rounded-md p-lg">
                <StatusHistory history={order.history} label="Whole-order history" />
              </section>
              <p className="font-body text-body-sm text-logo-slate">Something wrong with this order? <Link to="/account/tickets/new" state={{ orderNumber: order.orderNumber }} className="text-primary underline decoration-dotted">Contact support</Link></p>

              <ReasonModal
                open={Boolean(cancelTarget)}
                onClose={() => setCancelTarget(null)}
                title={cancelTarget === 'all' ? 'Cancel this order?' : 'Cancel this parcel?'}
                description="You can cancel until the parcel is being packed. A paid parcel is refunded in full to your original payment method."
                confirmLabel={cancelTarget === 'all' ? 'Cancel order' : 'Cancel parcel'}
                options={['Changed my mind', 'Ordered by mistake', 'Found a better price', 'Delivery takes too long']}
                onConfirm={cancel}
                busy={busy}
              />
            </>
          );
        }}
      </AsyncState>
    </AccountPage>
  );
}
