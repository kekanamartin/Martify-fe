import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import ReasonModal from '../../components/portal/ReasonModal';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { StatusHistory } from '../../components/ecommerce/OrderParcels';
import { shopApi } from '../../services/shopApi';
import { getVendors } from '../../services/adminLive';
import { PAYMENT_LABELS, paymentTone, statusTone } from '../../utils/status';
import { paymentRepeatsStatus } from '../../components/ecommerce/OrderBadges';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand, formatDeduction } from '../../utils/format';

const ORDER_STATUSES = ['PENDING_PAYMENT', 'PAYMENT_FAILED', 'PAYMENT_CONFIRMED', 'AWAITING_VENDOR_PROCESSING', 'PROCESSING', 'READY_FOR_COURIER_COLLECTION', 'DISPATCHED_TO_RETAIL_POINT', 'READY_FOR_COLLECTION', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'PARTIALLY_REFUNDED', 'REFUNDED'];
const label = (s) => s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ');

/** One parcel in the admin order detail, with the next valid status moves. */
function AdminParcel({ order, sub, canManage, onChanged }) {
  const { toast } = useToast();
  const parcel = order.parcels.find((p) => p.id === sub.id);
  const [next, setNext] = useState(sub.nextStatuses?.[0]?.status ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const move = async () => {
    setBusy(true);
    try {
      await shopApi.adminSetStatus(order.orderNumber, sub.subOrderNumber, { status: next, reason: reason || undefined });
      toast(next === 'CANCELLED' ? 'Parcel cancelled.' : 'Status updated.');
      setReason('');
      onChanged();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="border border-border rounded-md p-lg space-y-md">
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <p className="font-title text-body-medium text-on-surface tabular-nums">{sub.subOrderNumber} · {parcel?.vendor.name}</p>
          <p className="font-label text-label text-logo-slate">{sub.fulfilment === 'warehouse' ? 'Martify warehouse' : 'Vendor ships'} · Tracking {sub.trackingNumber} · {formatRand(sub.money.customerPaid)} paid · Commission {formatRand(sub.money.commission)}</p>
        </div>
        <Badge tone={statusTone(sub.status)} size="sm">{sub.statusLabel}</Badge>
      </div>
      <ul className="font-body text-body-sm space-y-xs">
        {sub.items.map((i) => <li key={i.id} className="flex justify-between gap-md"><span>{i.name} <span className="text-logo-slate">× {i.quantity}{i.cancelledQuantity > 0 && ` (${i.cancelledQuantity} cancelled)`}</span></span><span className="tabular-nums">{formatRand(i.lineTotal)}</span></li>)}
      </ul>
      {canManage && sub.nextStatuses?.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-sm items-end">
          <Field className="sm:col-span-5" as="select" label="Move to" value={next} onChange={(e) => setNext(e.target.value)}>{sub.nextStatuses.map((n) => <option key={n.status} value={n.status}>{n.label}</option>)}</Field>
          <Field className="sm:col-span-5" label={next === 'CANCELLED' ? 'Reason (required)' : 'Reason (optional)'} value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button className="sm:col-span-2" loading={busy} disabled={!next || (next === 'CANCELLED' && reason.trim().length < 3)} onClick={move}>Apply</Button>
        </div>
      )}
      <StatusHistory history={sub.history} />
    </section>
  );
}

/** Admin › Orders: server-side filters and paging, with a detail view showing the status history. */
export default function AdminOrdersPage() {
  usePageTitle('Orders');
  const { user } = useAuth();
  const { toast } = useToast();
  const canManage = user?.permissions?.includes('orders.manage');
  const [filters, setFilters] = useState({ status: '', paymentState: '', vendor: '', q: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const q = useDebounce(filters.q, 300).trim();
  const set = (k) => (e) => { setFilters((f) => ({ ...f, [k]: e.target.value })); setPage(1); };
  const query = useAsync(() => shopApi.adminOrders({ ...filters, q: q || undefined, page, pageSize: 15 }), [filters.status, filters.paymentState, filters.vendor, q, filters.from, filters.to, page]);
  const vendors = useAsync(() => getVendors(), []);
  const [openNumber, setOpenNumber] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const detail = useAsync(() => (openNumber ? shopApi.adminOrder(openNumber) : Promise.resolve(null)), [openNumber]);

  const cancelOrder = async (reason) => {
    setBusy(true);
    try {
      await shopApi.adminCancelOrder(openNumber, { reason });
      toast('Order cancelled. Refunds are sent for paid parcels.');
      setCancelling(false);
      detail.reload();
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const counts = query.data?.counts ?? {};
  const columns = [
    { key: 'n', header: 'Order', render: (o) => <><span className="font-medium tabular-nums">{o.orderNumber}</span><span className="block font-label text-label text-logo-slate">{formatDateTime(o.placedAt)}</span></> },
    { key: 'c', header: 'Customer', render: (o) => <>{o.customerName}<span className="block font-label text-label text-logo-slate">{o.email}</span></> },
    { key: 'v', header: 'Vendors', render: (o) => o.vendors.join(', ') },
    { key: 's', header: 'Status', render: (o) => <Badge tone={statusTone(o.status)} size="sm">{o.statusLabel}</Badge> },
    { key: 'p', header: 'Payment', render: (o) => (paymentRepeatsStatus(o.statusLabel, o.paymentState) ? <span className="text-logo-slate">As status</span> : <Badge tone={paymentTone(o.paymentState)} size="sm">{PAYMENT_LABELS[o.paymentState]}</Badge>) },
    { key: 't', header: 'Total', align: 'right', render: (o) => formatRand(o.total) },
  ];

  return (
    <PortalPage title="Orders" description="All customer orders. Filters and pages come from the server.">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-md bg-surface border border-border rounded-md p-lg">
        <Field as="select" label="Status" value={filters.status} onChange={set('status')}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{label(s)}{counts[s] ? ` (${counts[s]})` : ''}</option>)}
        </Field>
        <Field as="select" label="Payment" value={filters.paymentState} onChange={set('paymentState')}>
          <option value="">Any</option>{Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Field>
        <Field as="select" label="Vendor" value={filters.vendor} onChange={set('vendor')}>
          <option value="">All vendors</option>{(vendors.data ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </Field>
        <Field label="From" type="date" value={filters.from} onChange={set('from')} />
        <Field label="To" type="date" value={filters.to} onChange={set('to')} />
        <Field label="Search" placeholder="Order, email or tracking" value={filters.q} onChange={set('q')} icon="search" />
      </div>
      <ServerTable columns={columns} query={query} onPage={setPage} onRowClick={(o) => setOpenNumber(o.orderNumber)} rowKey={(o) => o.orderNumber} empty="No orders match these filters" emptyText="Change or clear the filters." />

      <Modal open={Boolean(openNumber)} onClose={() => setOpenNumber(null)} title={`Order ${openNumber ?? ''}`} size="lg" padded={false}>
        <div className="p-xl space-y-lg">
          <AsyncState query={detail}>
            {(o) => o && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-lg font-body text-body-sm">
                  <div className="rounded-md bg-muted p-lg">
                    <p className="font-label text-label text-logo-slate mb-xs">Customer</p>
                    <p className="text-on-surface">{o.customer.name}<br />{o.contact.email}{o.contact.phone && ` · ${o.contact.phone}`}</p>
                    <p className="font-label text-label text-logo-slate mt-sm mb-xs">{o.retailPoint ? 'Collect at' : 'Deliver to'}</p>
                    <p className="text-on-surface">{o.retailPoint ? `${o.retailPoint.name}, ${o.retailPoint.city}` : o.shippingAddress && `${o.shippingAddress.recipient}, ${o.shippingAddress.line1}, ${o.shippingAddress.suburb ? `${o.shippingAddress.suburb}, ` : ''}${o.shippingAddress.city}, ${o.shippingAddress.province} ${o.shippingAddress.postalCode}`}</p>
                  </div>
                  <dl className="rounded-md border border-border p-lg space-y-xs">
                    <div className="flex justify-between"><dt className="text-logo-slate">Status</dt><dd><Badge tone={statusTone(o.status)} size="sm">{o.statusLabel}</Badge></dd></div>
                    <div className="flex justify-between"><dt className="text-logo-slate">Payment</dt><dd>{paymentRepeatsStatus(o.statusLabel, o.paymentState) ? <span className="text-logo-slate">As status</span> : <Badge tone={paymentTone(o.paymentState)} size="sm">{PAYMENT_LABELS[o.paymentState]}</Badge>}</dd></div>
                    <div className="flex justify-between"><dt className="text-logo-slate">Subtotal</dt><dd className="tabular-nums">{formatRand(o.subtotal)}</dd></div>
                    {o.discount > 0 && <div className="flex justify-between"><dt className="text-logo-slate">Discount {o.couponCode && `(${o.couponCode})`}</dt><dd className="tabular-nums">{formatDeduction(o.discount)}</dd></div>}
                    <div className="flex justify-between"><dt className="text-logo-slate">Delivery</dt><dd className="tabular-nums">{formatRand(o.deliveryFee)}</dd></div>
                    <div className="flex justify-between font-title text-body-medium border-t border-border pt-xs"><dt>Total</dt><dd className="tabular-nums">{formatRand(o.total)}</dd></div>
                    {o.payments.map((p) => <p key={p.reference} className="font-label text-label text-logo-slate">{p.reference} · {p.status} · {p.mode}{p.refunded > 0 && ` · refunded ${formatRand(p.refunded)}`}</p>)}
                  </dl>
                </div>
                {o.subOrders.map((s) => <AdminParcel key={s.id} order={o} sub={s} canManage={canManage} onChanged={() => { detail.reload(); query.reload(); }} />)}
                <section className="border border-border rounded-md p-lg"><StatusHistory history={o.history} label="Whole-order history" /></section>
                {canManage && o.canCancel !== false && o.status !== 'CANCELLED' && <div className="flex justify-end"><Button variant="danger" icon="cancel" onClick={() => setCancelling(true)}>Cancel the whole order</Button></div>}
              </>
            )}
          </AsyncState>
        </div>
      </Modal>
      <ReasonModal open={cancelling} onClose={() => setCancelling(false)} title="Cancel this order?" description="Every parcel is cancelled, stock is released and paid parcels are refunded to the customer." confirmLabel="Cancel order" onConfirm={cancelOrder} busy={busy} />
    </PortalPage>
  );
}
