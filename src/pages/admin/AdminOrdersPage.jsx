import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import ReasonModal from '../../components/portal/ReasonModal';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { cancelAdminOrder, extendHold, getAdminOrders, refundOrder, runReport, vendorName } from '../../services/adminApi';
import { downloadCsv } from '../../utils/csv';
import { formatDateTime, formatRand } from '../../utils/format';

const ATTENTION = ['Pending payment', 'Payment failed', 'Delivery failed', 'Return requested'];
const DONE = ['Delivered', 'Collected by customer'];
const CLOSED = ['Cancelled', 'Refunded', 'Partially refunded'];
const CANCELLABLE = ['Pending payment', 'Payment confirmed', 'Awaiting vendor processing', 'Processing'];
const CANCEL_REASONS = ['Customer asked to cancel', 'Payment problem', 'Suspected fraud', 'Out of stock at vendor'];

/** Admin orders list and detail (Stitch "Orders (List & Detail)"). */
export default function AdminOrdersPage() {
  usePageTitle('Orders');
  const { data, loading, reload } = useAsync(() => getAdminOrders(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refund, setRefund] = useState(null);
  const order = data?.find((o) => o.id === openId);

  const doRefund = async (e) => {
    e.preventDefault();
    const ok = await run('refund', () => refundOrder(order.id, Number(refund.amount), refund.reason), 'Refund sent to the original payment method.');
    if (ok) { setRefund(null); reload(); }
  };

  const columns = [
    { key: 'id', header: 'Order', render: (o) => <span className="text-primary tabular-nums">#{o.id}</span> },
    { key: 'placedAt', header: 'Placed', render: (o) => <span className="tabular-nums text-logo-slate whitespace-nowrap">{formatDateTime(o.placedAt)}</span> },
    { key: 'customer', header: 'Customer' },
    { key: 'channel', header: 'Delivery', render: (o) => <span className="text-logo-slate">{o.channel}</span> },
    { key: 'vendors', header: 'Vendors', sort: (o) => o.vendorIds.length, render: (o) => o.vendorIds.length },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} size="sm" /> },
    { key: 'total', header: 'Total', align: 'right', render: (o) => formatRand(o.total) },
  ];

  return (
    <PortalPage title="Orders" description="Every customer order, split into one sub-order per vendor." actions={<Button variant="secondary" icon="download" onClick={async () => downloadCsv('martify-payments.csv', await runReport('reconciliation'))}>Export</Button>}>
      <DataTable
        columns={columns}
        rows={data ?? []}
        loading={loading}
        onRowClick={(o) => setOpenId(o.id)}
        searchText={(o) => `${o.id} ${o.customer} ${o.email} ${o.payfastRef} ${o.destination}`}
        searchPlaceholder="Order, customer, email or PayFast ref"
        filters={[
          { value: 'all', label: 'All' },
          { value: 'attention', label: 'Needs attention', test: (o) => ATTENTION.includes(o.status) },
          { value: 'progress', label: 'In progress', test: (o) => ![...ATTENTION, ...DONE, ...CLOSED].includes(o.status) },
          { value: 'done', label: 'Completed', test: (o) => DONE.includes(o.status) },
          { value: 'closed', label: 'Cancelled & refunded', test: (o) => CLOSED.includes(o.status) },
        ]}
      />

      <Drawer padded open={Boolean(order)} onClose={() => setOpenId(null)} title={order ? `Order #${order.id}` : ''} width="max-w-xl"
        footer={order && (
          <div className="flex flex-wrap gap-sm justify-end">
            {order.status === 'Ready for collection' && <Button variant="secondary" loading={busy === 'hold'} onClick={async () => { if (await run('hold', () => extendHold(order.id, 3), 'Hold extended by 3 days. The customer is notified.')) reload(); }}>Extend hold 3 days</Button>}
            {CANCELLABLE.includes(order.status) && <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancel order</Button>}
            {!['Pending payment', 'Payment failed', 'Cancelled', 'Refunded'].includes(order.status) && <Button onClick={() => setRefund({ amount: String(order.total - (order.refunded ?? 0)), reason: '' })}>Issue refund</Button>}
          </div>
        )}
      >
        {order && (
          <div className="space-y-lg">
            <StatusBadge status={order.status} />
            <DetailList items={[
              ['Placed', formatDateTime(order.placedAt)],
              ['Customer', order.customer],
              ['Email', order.email],
              ['Delivery', `${order.channel} · ${order.destination}`],
              ['Payment', order.payment],
              ['PayFast reference', order.payment === 'Wallet' ? '—' : order.payfastRef],
              order.holdExtendedDays && ['Hold extended', `${order.holdExtendedDays} days`],
              order.refunded && ['Refunded', formatRand(order.refunded)],
            ]} />
            {order.vendorIds.map((vid, i) => (
              <section key={vid} className="rounded-md border border-border p-md space-y-sm">
                <h3 className="font-body text-body-medium text-on-surface">Sub-order {order.id}-{String.fromCharCode(65 + i)} · {vendorName(vid)}</h3>
                <ul className="font-body text-body-sm divide-y divide-border">
                  {order.lines.filter((l) => l.vendorId === vid).map((l, j) => (
                    <li key={l.productId + j} className="flex justify-between gap-md py-xs"><span>{l.name} ×{l.qty}</span><span className="tabular-nums">{formatRand(l.price * l.qty)}</span></li>
                  ))}
                </ul>
              </section>
            ))}
            <dl className="font-body text-body-sm space-y-xs border-t border-border pt-md">
              <div className="flex justify-between"><dt className="text-logo-slate">Subtotal</dt><dd className="tabular-nums">{formatRand(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-logo-slate">Delivery</dt><dd className="tabular-nums">{order.delivery ? formatRand(order.delivery) : 'Free'}</dd></div>
              <div className="flex justify-between font-title text-body-medium"><dt>Total</dt><dd className="tabular-nums">{formatRand(order.total)}</dd></div>
            </dl>
          </div>
        )}
      </Drawer>

      <ReasonModal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?" description="The customer is refunded in full to the original payment method and every vendor is told to stop." options={CANCEL_REASONS} confirmLabel="Cancel order" busy={busy === 'cancel'}
        onConfirm={async (reason) => { if (await run('cancel', () => cancelAdminOrder(order.id, reason), 'Order cancelled and refund started.')) { setCancelOpen(false); reload(); } }} />

      <Modal open={Boolean(refund)} onClose={() => setRefund(null)} title="Issue a refund" size="sm">
        {refund && order && (
          <form onSubmit={doRefund} noValidate className="space-y-lg">
            <p className="font-body text-body-sm text-logo-slate">Goes back to {order.payment.includes('Wallet') ? 'the wallet and card used' : 'the original payment method'}. Up to {formatRand(order.total - (order.refunded ?? 0))}.</p>
            <Field label="Amount (R)" inputMode="decimal" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} />
            <Field as="textarea" rows={2} label="Reason (shown on the refund record)" value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setRefund(null)}>Cancel</Button><Button type="submit" loading={busy === 'refund'}>Refund</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
