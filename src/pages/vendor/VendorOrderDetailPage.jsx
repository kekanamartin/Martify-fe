import { useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { advanceVendorOrder, cancelVendorOrder, getVendorOrder } from '../../services/vendorApi';
import { VENDOR_CANCEL_REASONS } from '../../data/mockVendorPortal';
import { productById } from '../../data/mockProducts';
import { useToast } from '../../context/ToastContext';
import { cx, formatDateTime, formatRand } from '../../utils/format';

const STEPS = ['Awaiting vendor processing', 'Processing', 'Ready for collection by courier', 'Collected from vendor'];
const STEP_LABELS = ['New', 'Packing', 'Ready for Shipday', 'Collected'];

/**
 * Vendor order processing (Stitch "Order Detail (Processing)"): accept, pack, then
 * hand over to Shipday. Delivery is Shipday only, so there is no carrier choice.
 */
export default function VendorOrderDetailPage() {
  const { orderId } = useParams();
  const { toast } = useToast();
  const { data, loading, error } = useAsync(() => getVendorOrder(orderId), [orderId]);
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pack, setPack] = useState({ parcels: '1', weightKg: '' });
  const [packErr, setPackErr] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState(VENDOR_CANCEL_REASONS[0]);
  const o = order ?? data;
  usePageTitle(`Order ${orderId}`);

  if (error) return <PortalPage title="Order not found"><EmptyState icon="receipt_long" title="We couldn't find that order" action={<Button to="/vendor/orders">Back to orders</Button>} /></PortalPage>;
  if (loading || !o) return <PortalPage title={`Order #${orderId}`}><Skeleton className="h-80" /></PortalPage>;

  const step = STEPS.indexOf(o.status);
  const total = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  const vendorShips = o.fulfilment === 'vendor';

  const advance = async () => {
    setPackErr('');
    setBusy(true);
    try {
      const updated = await advanceVendorOrder(o.id, { parcels: Number(pack.parcels), weightKg: Number(pack.weightKg) });
      setOrder(updated);
      toast(updated.status === 'Processing' ? 'Order accepted. Pack it before the cut-off.' : `Shipday collection booked (${updated.shipdayRef}).`);
    } catch (err) {
      setPackErr(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      setOrder(await cancelVendorOrder(o.id, reason));
      toast('Order cancelled. The customer is refunded for this item automatically.', { tone: 'info' });
      setCancelOpen(false);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalPage
      crumbs={[{ label: 'Incoming orders', to: '/vendor/orders' }, { label: `#${o.id}` }]}
      title={`Order #${o.id}`}
      description={`Placed ${formatDateTime(o.placedAt)} · ${o.customer} · ${o.destination}`}
      actions={<><StatusBadge status={o.status} /><Button variant="secondary" size="sm" icon="print" onClick={() => window.print()}>Packing slip</Button></>}
    >
      {!vendorShips && (
        <p className="flex items-start gap-sm rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface"><Icon name="warehouse" className="text-title-md text-primary" />Martify picks and ships this order from the warehouse. Nothing to do here.</p>
      )}

      {vendorShips && o.status !== 'Cancelled' && (
        <ol className="grid grid-cols-4 gap-sm" aria-label="Order progress">
          {STEP_LABELS.map((s, i) => (
            <li key={s} aria-current={i === step ? 'step' : undefined} className="flex flex-col gap-xs">
              <span className={cx('h-1.5 rounded-full transition-colors duration-surface-enter', i <= step ? 'bg-primary' : 'bg-border')} />
              <span className={cx('font-label text-label', i <= step ? 'text-on-surface' : 'text-logo-slate')}>{s}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-lg items-start">
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Items to pack</h2>
          <ul className="divide-y divide-border">
            {o.items.map((it) => (
              <li key={it.productId + it.variant} className="flex items-center gap-md py-md">
                <img src={productById[it.productId]?.images[0]} alt="" className="w-16 h-16 rounded object-cover bg-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-body text-body-medium text-on-surface">{it.name}</p>
                  <p className="font-label text-label text-logo-slate">SKU {it.sku} · {it.variant} · Qty <strong className="text-on-surface">{it.qty}</strong></p>
                </div>
                <p className="font-body text-body-sm tabular-nums">{formatRand(it.price * it.qty)}</p>
              </li>
            ))}
          </ul>
          <p className="flex justify-between pt-md border-t border-border font-title text-body-medium"><span>Order value</span><span className="tabular-nums">{formatRand(total)}</span></p>
        </section>

        <aside className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md lg:sticky lg:top-[96px]">
          {o.status === 'Awaiting vendor processing' && (
            <>
              <h2 className="font-title text-title-md text-on-surface">Accept the order</h2>
              <p className="font-body text-body-sm text-logo-slate">Check you have the stock, then start packing. Dispatch by {o.dispatchBy && formatDateTime(o.dispatchBy)}.</p>
              <Button block loading={busy} icon="check" onClick={advance}>Accept & start packing</Button>
            </>
          )}
          {o.status === 'Processing' && (
            <>
              <h2 className="font-title text-title-md text-on-surface">Ready for Shipday</h2>
              <p className="font-body text-body-sm text-logo-slate">Enter the packed details and we'll book the Shipday driver. Print the label they bring or the one we email you.</p>
              <div className="grid grid-cols-2 gap-md">
                <Field label="Parcels" inputMode="numeric" value={pack.parcels} onChange={(e) => setPack({ ...pack, parcels: e.target.value })} />
                <Field label="Packed weight (kg)" inputMode="decimal" value={pack.weightKg} onChange={(e) => setPack({ ...pack, weightKg: e.target.value })} />
              </div>
              {packErr && <p role="alert" className="font-body text-body-sm text-error">{packErr}</p>}
              <Button block loading={busy} icon="local_shipping" onClick={advance}>Book Shipday collection</Button>
            </>
          )}
          {['Ready for collection by courier', 'Collected from vendor'].includes(o.status) && (
            <>
              <h2 className="font-title text-title-md text-on-surface">{o.status === 'Collected from vendor' ? 'Handed over' : 'Waiting for the driver'}</h2>
              <dl className="font-body text-body-sm space-y-xs">
                <div className="flex justify-between"><dt className="text-logo-slate">Shipday reference</dt><dd className="tabular-nums">{o.shipdayRef}</dd></div>
                {o.parcels && <div className="flex justify-between"><dt className="text-logo-slate">Parcels</dt><dd>{o.parcels} · {o.packedWeightKg} kg</dd></div>}
              </dl>
              <p className="font-body text-body-sm text-logo-slate">The driver scans the parcel when they collect it. You'll see the status change here.</p>
            </>
          )}
          {o.status === 'Cancelled' && <p className="font-body text-body-sm text-on-surface">Cancelled: {o.cancelReason}. The customer was refunded for this item.</p>}
          {!vendorShips && <p className="font-body text-body-sm text-logo-slate">Status updates come from the warehouse and Retail Point scans.</p>}
          {vendorShips && ['Awaiting vendor processing', 'Processing'].includes(o.status) && (
            <button type="button" onClick={() => setCancelOpen(true)} className="w-full text-center font-navigation text-navigation text-error hover:underline">Can't fulfil? Cancel this order</button>
          )}
        </aside>
      </div>

      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
        <h2 className="font-title text-title-md text-on-surface mb-md">History</h2>
        <ul className="border-l-2 border-border pl-lg space-y-sm">
          {[...o.history].reverse().map((h) => <li key={h.status + h.at} className="font-body text-body-sm"><span className="text-on-surface">{h.status}</span><span className="text-logo-slate tabular-nums"> · {formatDateTime(h.at)}</span></li>)}
        </ul>
      </section>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?" size="sm">
        <div className="space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">Vendors can only cancel items that are out of stock. The customer is refunded for this item automatically.</p>
          <Field as="select" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
            {VENDOR_CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}
          </Field>
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>Keep order</Button>
            <Button variant="danger" loading={busy} onClick={cancel}>Cancel order</Button>
          </div>
        </div>
      </Modal>
    </PortalPage>
  );
}
