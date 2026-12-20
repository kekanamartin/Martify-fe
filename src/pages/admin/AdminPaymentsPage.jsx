import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatRand } from '../../utils/format';

const STATUSES = ['PENDING', 'COMPLETE', 'FAILED', 'CANCELLED', 'PARTIALLY_REFUNDED', 'REFUNDED'];
const tone = (s) => (s === 'COMPLETE' ? 'success' : ['FAILED', 'CANCELLED'].includes(s) ? 'danger' : s === 'PENDING' ? 'outline' : 'info');

/** Admin › Payments: PayFast payments, their notifications (ITN log) and refunds. */
export default function AdminPaymentsPage() {
  usePageTitle('Payments');
  const { user } = useAuth();
  const { toast } = useToast();
  const canRefund = user?.permissions?.includes('payments.refund');
  const [filters, setFilters] = useState({ status: '', q: '' });
  const [page, setPage] = useState(1);
  const q = useDebounce(filters.q, 300).trim();
  const query = useAsync(() => shopApi.adminPayments({ status: filters.status, q: q || undefined, page, pageSize: 15 }), [filters.status, q, page]);
  const [openId, setOpenId] = useState(null);
  const detail = useAsync(() => (openId ? shopApi.adminPayment(openId) : Promise.resolve(null)), [openId]);
  const [refund, setRefund] = useState({ amount: '', reason: '', busy: false, error: '' });

  const sendRefund = async (e) => {
    e.preventDefault();
    setRefund((r) => ({ ...r, busy: true, error: '' }));
    try {
      const res = await shopApi.adminRefund(openId, { amount: Number(refund.amount), reason: refund.reason });
      toast(res.status === 'COMPLETED' ? 'Refund sent.' : `Refund failed: ${res.failureReason ?? 'try again'}`, { tone: res.status === 'COMPLETED' ? 'success' : 'error' });
      setRefund({ amount: '', reason: '', busy: false, error: '' });
      detail.reload();
      query.reload();
    } catch (err) {
      setRefund((r) => ({ ...r, busy: false, error: err.fields?.amount ?? err.fields?.reason ?? err.message }));
    }
  };

  const retry = async (id) => {
    try {
      const r = await shopApi.adminRetryRefund(id);
      toast(r.status === 'COMPLETED' ? 'Refund sent.' : 'The refund failed again.', { tone: r.status === 'COMPLETED' ? 'success' : 'error' });
      detail.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const columns = [
    { key: 'r', header: 'Reference', render: (p) => <><span className="font-medium tabular-nums">{p.reference}</span><span className="block font-label text-label text-logo-slate">{formatDateTime(p.createdAt)}</span></> },
    { key: 'o', header: 'Order', render: (p) => p.orderNumber },
    { key: 'm', header: 'Mode', render: (p) => <Badge tone={p.mode === 'live' ? 'success' : 'outline'} size="sm">{p.mode}</Badge> },
    { key: 's', header: 'Status', render: (p) => <Badge tone={tone(p.status)} size="sm">{p.status.replaceAll('_', ' ').toLowerCase()}</Badge> },
    { key: 'v', header: 'Verified', render: (p) => (p.verifiedAt ? formatDateTime(p.verifiedAt) : 'Not yet') },
    { key: 'a', header: 'Amount', align: 'right', render: (p) => <>{formatRand(p.amount)}{p.amountRefunded > 0 && <span className="block font-label text-label text-logo-slate">refunded {formatRand(p.amountRefunded)}</span>}</> },
  ];

  return (
    <PortalPage title="Payments" description="Payments are marked complete only after the server has checked PayFast's notification.">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md bg-surface border border-border rounded-md p-lg">
        <Field as="select" label="Status" value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value })); setPage(1); }}><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ').toLowerCase()}</option>)}</Field>
        <Field className="sm:col-span-2" label="Search" placeholder="Payment reference, PayFast id or order number" value={filters.q} onChange={(e) => { setFilters((f) => ({ ...f, q: e.target.value })); setPage(1); }} icon="search" />
      </div>
      <ServerTable columns={columns} query={query} onPage={setPage} onRowClick={(p) => setOpenId(p.id)} empty="No payments match" emptyText="Change or clear the filters." />

      <Modal open={Boolean(openId)} onClose={() => setOpenId(null)} title="Payment details" size="lg" padded={false}>
        <div className="p-xl space-y-lg">
          <AsyncState query={detail}>
            {(p) => p && (
              <>
                <dl className="grid grid-cols-2 gap-md font-body text-body-sm">
                  {[['Reference', p.reference], ['Order', p.orderNumber], ['PayFast id', p.providerPaymentId ?? 'Not received'], ['Mode', p.mode], ['Amount', formatRand(p.amount)], ['Refunded', formatRand(p.amountRefunded)], ['Method', p.paymentMethod ?? 'Unknown'], ['Failure reason', p.failureReason ?? 'None']].map(([k, v]) => <div key={k}><dt className="font-label text-label text-logo-slate">{k}</dt><dd className="text-on-surface break-all">{v}</dd></div>)}
                </dl>
                <section>
                  <h3 className="font-title text-body-medium mb-sm">PayFast notifications (ITN)</h3>
                  {p.notifications.length === 0 ? <p className="font-body text-body-sm text-logo-slate">No notification received yet.</p> : (
                    <ul className="divide-y divide-border border border-border rounded-md font-body text-body-sm">
                      {p.notifications.map((n) => <li key={n.id} className="px-md py-sm flex flex-wrap justify-between gap-md"><span>{formatDateTime(n.createdAt)} · {n.paymentStatus} · {n.simulated ? 'simulated' : n.sourceIp}</span><Badge tone={n.result === 'processed' ? 'success' : n.result === 'rejected' ? 'danger' : 'outline'} size="sm">{n.result}{n.reason ? `: ${n.reason}` : ''}</Badge></li>)}
                    </ul>
                  )}
                </section>
                <section>
                  <h3 className="font-title text-body-medium mb-sm">Refunds</h3>
                  {p.refunds.length === 0 ? <p className="font-body text-body-sm text-logo-slate">No refunds on this payment.</p> : (
                    <ul className="divide-y divide-border border border-border rounded-md font-body text-body-sm">
                      {p.refunds.map((r) => <li key={r.id} className="px-md py-sm flex flex-wrap items-center justify-between gap-md"><span>{r.reference} · {formatRand(r.amount)} · {r.reason}{r.failureReason && ` · ${r.failureReason}`}</span><span className="flex items-center gap-sm"><Badge tone={r.status === 'COMPLETED' ? 'success' : r.status === 'FAILED' ? 'danger' : 'outline'} size="sm">{r.status.toLowerCase()}</Badge>{r.status === 'FAILED' && canRefund && <Button size="sm" variant="secondary" onClick={() => retry(r.id)}>Retry</Button>}</span></li>)}
                    </ul>
                  )}
                </section>
                {canRefund && ['COMPLETE', 'PARTIALLY_REFUNDED'].includes(p.status) && (
                  <form onSubmit={sendRefund} noValidate className="grid grid-cols-1 sm:grid-cols-12 gap-sm items-end border-t border-border pt-lg">
                    <Field className="sm:col-span-3" label="Refund amount (R)" type="number" min="0" step="0.01" value={refund.amount} onChange={(e) => setRefund((r) => ({ ...r, amount: e.target.value }))} hint={`Up to ${formatRand(p.amount - p.amountRefunded)}`} />
                    <Field className="sm:col-span-7" label="Reason" value={refund.reason} onChange={(e) => setRefund((r) => ({ ...r, reason: e.target.value }))} error={refund.error} />
                    <Button className="sm:col-span-2" type="submit" loading={refund.busy} disabled={!(Number(refund.amount) > 0) || refund.reason.trim().length < 3}>Refund</Button>
                  </form>
                )}
              </>
            )}
          </AsyncState>
        </div>
      </Modal>
    </PortalPage>
  );
}
