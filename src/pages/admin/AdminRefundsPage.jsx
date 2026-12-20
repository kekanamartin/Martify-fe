import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import StatusBadge from '../../components/portal/StatusBadge';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { REFUND_STATUS } from '../../components/finance/labels';
import { adminFin } from '../../services/financeApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate, formatRand } from '../../utils/format';

const DISPUTE_STATUS = { OPEN: 'Open', REFUNDED: 'Refunded', PARTIALLY_REFUNDED: 'Partly refunded', REJECTED: 'Rejected' };

/** Refunds and disputes. Returns create their own refund when the goods are checked in; Finance can also refund by hand or decide a dispute. */
export default function AdminRefundsPage() {
  usePageTitle('Refunds & Disputes');
  const { user } = useAuth();
  const manage = can(user, ['finance.manage']);
  const [tab, setTab] = useState('refunds');
  return (
    <PortalPage title="Refunds & disputes" description="Every refund shows how much came from the vendor and how much from Martify.">
      <Tabs tabs={[{ value: 'refunds', label: 'Refunds' }, { value: 'disputes', label: 'Disputes' }]} value={tab} onChange={setTab} />
      {tab === 'refunds' ? <Refunds manage={manage} /> : <Disputes manage={manage} />}
    </PortalPage>
  );
}

function Refunds({ manage }) {
  const [status, setStatus] = useState('');
  const [order, setOrder] = useState('');
  const { query, setPage } = usePaged((p) => adminFin.refunds(p), { ...(status && { status }), ...(order.trim() && { order: order.trim() }) }, 20);
  const [run, busy] = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ orderNumber: '', parcel: '', amount: '', reason: '', destination: '' });
  const [errors, setErrors] = useState({});
  const create = async (e) => {
    e.preventDefault();
    const amount = Number(f.amount);
    const err = {};
    if (f.orderNumber.trim().length < 5) err.orderNumber = 'Enter the order number.';
    if (!(amount > 0)) err.amount = 'Enter an amount above zero.';
    if (f.reason.trim().length < 3) err.reason = 'Give a reason.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const r = await run('create', () => adminFin.createRefund({ orderNumber: f.orderNumber.trim(), ...(f.parcel.trim() && { parcel: f.parcel.trim() }), amount, reason: f.reason.trim(), ...(f.destination && { destination: f.destination }) }), 'Refund created.');
    if (r) { setOpen(false); setF({ orderNumber: '', parcel: '', amount: '', reason: '', destination: '' }); query.reload(); }
  };
  return (
    <div className="space-y-lg">
      <div className="flex flex-wrap items-end justify-between gap-md">
        <div className="flex flex-wrap gap-md">
          <Field as="select" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="PENDING">Pending</option><option value="FAILED">Failed</option><option value="COMPLETED">Refunded</option></Field>
          <Field label="Order number" placeholder="MTF-26-…" value={order} onChange={(e) => setOrder(e.target.value)} />
        </div>
        {manage && <Button icon="add" onClick={() => setOpen(true)}>Refund an order</Button>}
      </div>
      <ServerTable
        query={query} onPage={setPage} empty="No refunds" minWidth={900}
        columns={[
          { key: 'createdAt', header: 'Date', render: (r) => formatDate(r.completedAt ?? r.createdAt) },
          { key: 'orderNumber', header: 'Order', render: (r) => <span>{r.orderNumber}<span className="block font-label text-label text-logo-slate">{r.parcel ?? ''}{r.vendor ? ` · ${r.vendor}` : ''}</span></span> },
          { key: 'amount', header: 'Refund', align: 'right', render: (r) => <span>{formatRand(r.amount)}<span className="block font-label text-label text-logo-slate">{r.toWallet > 0 ? `wallet ${formatRand(r.toWallet)}` : 'original payment'}</span></span> },
          { key: 'split', header: 'Vendor / Martify', align: 'right', render: (r) => `${formatRand(r.vendorShare)} / ${formatRand(r.martifyShare)}` },
          { key: 'status', header: 'Status', render: (r) => <span><StatusBadge status={REFUND_STATUS[r.status] ?? r.status} size="sm" />{r.failureReason && <span className="block font-label text-label text-error">{r.failureReason}</span>}</span> },
          { key: 'reason', header: 'Reason', render: (r) => <span className="break-words">{r.reason}{r.returnReference ? <span className="block font-label text-label text-logo-slate">{r.returnReference}</span> : null}</span> },
          { key: 'actions', header: '', render: (r) => manage && r.status !== 'COMPLETED' && <Button size="sm" variant="secondary" loading={busy === r.id} onClick={async () => { if (await run(r.id, () => adminFin.retryRefund(r.id), 'Refund sent again.')) query.reload(); }}>Send again</Button> },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Refund an order" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy === 'create'} onClick={create}>Refund</Button></>}>
        <form onSubmit={create} className="space-y-md">
          <p className="font-body text-body-sm text-logo-slate">For a goodwill refund or a fix. The vendor’s share comes off their balance in the parcel’s own ratio. Goods that come back are refunded automatically when they are checked in.</p>
          <Field label="Order number" value={f.orderNumber} onChange={(e) => setF({ ...f, orderNumber: e.target.value })} error={errors.orderNumber} required />
          <Field label="Parcel (optional)" placeholder="MTF-26-ABC123-1" value={f.parcel} onChange={(e) => setF({ ...f, parcel: e.target.value })} />
          <Field label="Amount (R)" type="number" step="0.01" min="0" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} error={errors.amount} required />
          <Field as="select" label="Send to" value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })}><option value="">As set in Settings</option><option value="ORIGINAL">Original payment method</option><option value="WALLET">Customer wallet</option></Field>
          <Field as="textarea" label="Reason" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} error={errors.reason} required />
        </form>
      </Modal>
    </div>
  );
}

function Disputes({ manage }) {
  const query = useAsync(() => adminFin.disputes(), []);
  const [open, setOpen] = useState(null);
  const [d, setD] = useState({ decision: 'REFUND', amount: '', note: '' });
  const [run, busy] = useAction();
  const decide = async (e) => {
    e.preventDefault();
    if (d.note.trim().length < 3) return;
    const body = { decision: d.decision, note: d.note.trim(), ...(d.decision === 'PARTIAL_REFUND' && { amount: Number(d.amount) }) };
    if (await run('decide', () => adminFin.decide(open.id, body), 'Decision saved and the customer was told.')) { setOpen(null); query.reload(); }
  };
  return (
    <AsyncState query={query}>
      {(r) => (r.items.length === 0 ? <EmptyState icon="gavel" title="No disputes">A dispute appears when a customer raises one about an order.</EmptyState> : (
        <div className="space-y-sm">
          {r.items.map((x) => (
            <article key={x.id} className="bg-surface border border-border rounded-md p-lg flex flex-wrap items-start justify-between gap-md">
              <div className="min-w-0 flex-1">
                <p className="font-body text-body-medium">{x.orderNumber} <span className="text-logo-slate">· ticket {x.ticket} · order total {formatRand(x.orderTotal)}</span></p>
                <p className="font-body text-body-sm text-logo-slate break-words">{x.message}</p>
                {x.decisionNote && <p className="font-body text-body-sm mt-xs">Decision: {x.decisionNote}</p>}
              </div>
              <div className="flex items-center gap-sm"><StatusBadge status={DISPUTE_STATUS[x.status]} size="sm" />{manage && x.status === 'OPEN' && <Button size="sm" onClick={() => { setOpen(x); setD({ decision: 'REFUND', amount: '', note: '' }); }}>Decide</Button>}</div>
            </article>
          ))}
        </div>
      ))}
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Decide dispute" footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button><Button loading={busy === 'decide'} onClick={decide}>Save decision</Button></>}>
        {open && (
          <form onSubmit={decide} className="space-y-md">
            <p className="font-body text-body-sm">{open.message}</p>
            <Field as="select" label="Decision" value={d.decision} onChange={(e) => setD({ ...d, decision: e.target.value })}><option value="REFUND">Refund the whole order or parcel</option><option value="PARTIAL_REFUND">Refund part</option><option value="REJECT">No refund</option></Field>
            {d.decision === 'PARTIAL_REFUND' && <Field label="Amount (R)" type="number" step="0.01" min="0" value={d.amount} onChange={(e) => setD({ ...d, amount: e.target.value })} required />}
            <Field as="textarea" label="Reason shown to the customer" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} required />
          </form>
        )}
      </Modal>
    </AsyncState>
  );
}
