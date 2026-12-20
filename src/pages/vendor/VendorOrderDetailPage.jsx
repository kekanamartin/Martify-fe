import { useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ReasonModal from '../../components/portal/ReasonModal';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { StatusHistory } from '../../components/ecommerce/OrderParcels';
import { shopApi } from '../../services/shopApi';
import { statusTone } from '../../utils/status';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand, formatDeduction } from '../../utils/format';

const CANCEL_STATES = ['PAYMENT_CONFIRMED', 'AWAITING_VENDOR_PROCESSING', 'PROCESSING'];

/** Vendor › Order detail: process the parcel (moves allowed by the status engine) or cancel an out-of-stock item. */
export default function VendorOrderDetailPage() {
  const { orderId } = useParams();
  usePageTitle('Order detail');
  const { toast } = useToast();
  const query = useAsync(() => shopApi.vendorOrder(orderId), [orderId]);
  const [busy, setBusy] = useState(null);
  const [courierRef, setCourierRef] = useState('');
  const [cancelItem, setCancelItem] = useState(null);

  const move = async (status) => {
    setBusy(status);
    try {
      await shopApi.vendorSetStatus(orderId, { status, courierReference: status === 'READY_FOR_COURIER_COLLECTION' && courierRef ? courierRef : undefined });
      toast('Status updated. The customer has been told.');
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
      query.reload();
    } finally {
      setBusy(null);
    }
  };

  const outOfStock = async (reason) => {
    setBusy('cancel');
    try {
      const res = await shopApi.vendorCancelItem(orderId, cancelItem.id, { reason: reason || 'Out of stock' });
      toast(res.subOrderCancelled ? 'Item cancelled. The whole parcel was cancelled and the customer refunded.' : `Item cancelled. The customer is refunded ${formatRand(res.refund)}.`);
      setCancelItem(null);
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <PortalPage title="Order detail" crumbs={[{ label: 'Incoming orders', to: '/vendor/orders' }, { label: 'Parcel' }]}>
      <AsyncState query={query}>
        {(o) => {
          const canCancel = o.fulfilment === 'vendor' && CANCEL_STATES.includes(o.status);
          return (
            <>
              <div className="flex flex-wrap items-start justify-between gap-md">
                <div>
                  <h2 className="font-title text-title-md text-on-surface tabular-nums">{o.subOrderNumber}</h2>
                  <p className="font-body text-body-sm text-logo-slate">Placed {formatDateTime(o.placedAt)} · Paid {o.paidAt ? formatDateTime(o.paidAt) : 'not yet'} · Tracking {o.trackingNumber}</p>
                </div>
                <Badge tone={statusTone(o.status)}>{o.statusLabel}</Badge>
              </div>

              {o.fulfilment === 'warehouse' ? (
                <p className="rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface">This parcel ships from the Martify warehouse{o.warehouse ? ` (${o.warehouse.name})` : ''}, so the warehouse team processes it. You cannot change its status.</p>
              ) : o.nextStatuses.length > 0 ? (
                <section className="bg-surface border border-border rounded-md p-lg space-y-md">
                  <h2 className="font-title text-body-medium text-on-surface">Next step</h2>
                  {o.nextStatuses.some((n) => n.status === 'READY_FOR_COURIER_COLLECTION') && (
                    <Field label="Courier waybill (optional)" value={courierRef} onChange={(e) => setCourierRef(e.target.value)} hint="Add it if you already have one." />
                  )}
                  <div className="flex flex-wrap gap-sm">
                    {o.nextStatuses.map((n) => <Button key={n.status} loading={busy === n.status} onClick={() => move(n.status)}>{n.label}</Button>)}
                  </div>
                </section>
              ) : (
                <p className="rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface">There is nothing for you to do on this parcel right now.</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                <section className="rounded-md bg-muted p-lg">
                  <p className="font-label text-label text-logo-slate mb-xs">Ship to</p>
                  {o.destination.type === 'home' ? (
                    <p className="font-body text-body-sm text-on-surface">{o.destination.recipient}<br />{o.destination.suburb && `${o.destination.suburb}, `}{o.destination.city}, {o.destination.province}</p>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface">Retail Point: {o.destination.retailPoint.name}, {o.destination.retailPoint.city}</p>
                  )}
                  <p className="font-label text-label text-logo-slate mt-sm">Full address and phone are shared with the courier only. Weight {o.weightKg} kg.</p>
                </section>
                <dl className="rounded-md border border-border p-lg font-body text-body-sm space-y-xs">
                  <div className="flex justify-between"><dt className="text-logo-slate">Customer paid for goods</dt><dd className="tabular-nums">{formatRand(o.money.subtotal - o.money.discount)}</dd></div>
                  {o.money.refunded > 0 && <div className="flex justify-between"><dt className="text-logo-slate">Refunded to the customer</dt><dd className="tabular-nums">{formatRand(o.money.refunded)}</dd></div>}
                  {o.money.discount > 0 && <div className="flex justify-between"><dt className="text-logo-slate">Discounts (you fund {formatRand(o.money.discountFundedByVendor)})</dt><dd className="tabular-nums">{formatRand(o.money.discount)}</dd></div>}
                  <div className="flex justify-between"><dt className="text-logo-slate">Commission</dt><dd className="tabular-nums">{formatDeduction(o.money.commission)}</dd></div>
                  {o.money.vatIncluded > 0 && <div className="flex justify-between"><dt className="text-logo-slate">VAT included</dt><dd className="tabular-nums">{formatRand(o.money.vatIncluded)}</dd></div>}
                  <div className="flex justify-between pt-xs border-t border-border font-title text-body-medium"><dt>Your amount</dt><dd className="tabular-nums">{formatRand(o.money.vendorAmount)}</dd></div>
                </dl>
              </div>

              <section className="bg-surface border border-border rounded-md">
                <h2 className="font-title text-body-medium text-on-surface px-lg py-md border-b border-border">Items to pack</h2>
                <ul className="divide-y divide-border">
                  {o.items.map((it) => (
                    <li key={it.id} className="flex flex-wrap items-center gap-md px-lg py-md">
                      <img src={it.image} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-body-medium text-on-surface">{it.name}</p>
                        <p className="font-label text-label text-logo-slate">SKU {it.sku} · Qty {it.quantity - it.cancelledQuantity}{it.cancelledQuantity > 0 && ` (${it.cancelledQuantity} cancelled)`}{it.variantOptions && ` · ${Object.values(it.variantOptions).join(' · ')}`}</p>
                      </div>
                      <span className="font-body text-body-sm tabular-nums">{formatRand(it.lineTotal)}</span>
                      {canCancel && it.quantity - it.cancelledQuantity > 0 && <Button size="sm" variant="secondary" icon="inventory" onClick={() => setCancelItem(it)}>Out of stock</Button>}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bg-surface border border-border rounded-md p-lg"><StatusHistory history={o.history} /></section>

              <ReasonModal
                open={Boolean(cancelItem)}
                onClose={() => setCancelItem(null)}
                title="Cancel this item?"
                description={cancelItem ? `${cancelItem.name} will be removed, its stock set to 0 and the customer refunded. If it is the last item the whole parcel is cancelled.` : ''}
                confirmLabel="Cancel item"
                options={['Out of stock', 'Damaged in storage', 'Cannot supply']}
                onConfirm={outOfStock}
                busy={busy === 'cancel'}
              />
            </>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
