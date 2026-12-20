import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import DetailList from '../../components/portal/DetailList';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import Pill from '../../components/ops/Pill';
import { adminLogistics } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { label } from '../../components/ops/status';
import { formatDateTime, formatRand } from '../../utils/format';

const TABS = [['REQUESTED', 'To decide'], ['APPROVED', 'Approved'], ['IN_TRANSIT', 'On the way'], ['RECEIVED', 'Received'], ['', 'All']];

/** Admin › Returns: customer returns, uncollected parcels and failed deliveries. Approve or reject, and follow the logistics steps. The refund starts when the goods are checked in. */
export default function AdminReturnsPage() {
  usePageTitle('Returns');
  const { user } = useAuth();
  const decider = can(user, ['returns.manage']);
  const [tab, setTab] = useState('REQUESTED');
  const { query, setPage } = usePaged(adminLogistics.returns, tab ? { status: tab } : {});
  const [openId, setOpenId] = useState(null);
  const detail = useAsync(() => (openId ? adminLogistics.returnOne(openId) : Promise.resolve(null)), [openId]);
  const [note, setNote] = useState('');
  const [run, busy] = useAction();
  const decide = async (action) => {
    const ok = await run(action, () => adminLogistics.returnDecision(openId, action, note ? { note } : {}), action === 'approve' ? 'Return approved. The customer was told what to do next.' : 'Return rejected. The customer was told.');
    if (ok) { setNote(''); detail.reload(); query.reload(); }
  };
  return (
    <PortalPage title="Returns" description="Approve or reject returns and follow them back to the warehouse. Refunds are paid in a later module.">
      <Tabs value={tab} onChange={setTab} tabs={TABS.map(([value, l]) => ({ value, label: l }))} />
      <ServerTable query={query} onPage={setPage} onRowClick={(r) => setOpenId(r.id)} empty="No returns here" emptyText="Returns appear when a customer asks for one, a parcel is not collected, or a delivery fails." emptyIcon="assignment_return"
        columns={[
          { key: 'reference', header: 'Return', render: (r) => <span><span className="font-medium text-primary">{r.reference}</span><span className="block font-label text-label text-logo-slate">{r.orderNumber}</span></span> },
          { key: 'kind', header: 'Kind', render: (r) => label(r.kind) },
          { key: 'reason', header: 'Reason', render: (r) => label(r.reason) },
          { key: 'method', header: 'How', render: (r) => label(r.method) },
          { key: 'at', header: 'Asked', render: (r) => formatDateTime(r.requestedAt) },
          { key: 'status', header: 'Status', render: (r) => <Pill code={r.status} /> },
        ]} />
      <Modal open={Boolean(openId)} onClose={() => setOpenId(null)} title="Return" size="lg">
        {openId && (
          <AsyncState query={detail}>
            {(r) => r && (
              <div className="space-y-lg">
                <div className="flex flex-wrap items-center justify-between gap-md"><p className="font-title text-title-md">{r.reference}</p><Pill code={r.status} /></div>
                <DetailList items={[['Order', r.orderNumber], ['Parcel', r.trackingNumber], ['Kind', label(r.kind)], ['Reason', label(r.reason)], ['Return window', label(r.window)], ['How it comes back', label(r.method)], ['Asked', formatDateTime(r.requestedAt)], r.decidedAt && ['Decided', formatDateTime(r.decidedAt)], r.receivedAt && ['Received at warehouse', formatDateTime(r.receivedAt)], ['Refund', r.refund ? `${r.refund.reference}: ${formatRand(r.refund.amount)} (${r.refund.status === 'COMPLETED' ? 'paid' : r.refund.status.toLowerCase()}${r.refund.toWallet > 0 ? `, ${formatRand(r.refund.toWallet)} to wallet` : ''})` : r.refundStatus === 'NOT_REQUIRED' ? 'Nothing to refund' : 'Starts when the goods are checked in']]} />
                {r.details && <p className="font-body text-body-sm">Customer says: “{r.details}”</p>}
                {r.decisionNote && <p className="font-body text-body-sm text-logo-slate">Note: {r.decisionNote}</p>}
                <ul className="divide-y divide-border">
                  {r.items.map((i) => (
                    <li key={i.id} className="py-sm flex flex-wrap justify-between gap-md font-body text-body-sm">
                      <span>{i.name}<span className="block font-label text-label text-logo-slate">{i.sku}</span></span>
                      <span className="tabular-nums">{i.quantity} unit(s){r.status === 'RECEIVED' ? ` · received ${i.received} · ${i.outcome === 'RESTOCK' ? 'back on the shelf' : i.outcome === 'DAMAGED' ? 'damaged' : ''}` : ''}</span>
                    </li>
                  ))}
                </ul>
                {r.status === 'REQUESTED' && decider && (
                  <div className="space-y-md">
                    <Field as="textarea" label="Note for the customer (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} inputClassName="min-h-[80px]" />
                    <div className="flex gap-sm"><Button loading={busy === 'approve'} onClick={() => decide('approve')}>Approve</Button><Button variant="danger" loading={busy === 'reject'} onClick={() => decide('reject')}>Reject</Button></div>
                  </div>
                )}
              </div>
            )}
          </AsyncState>
        )}
      </Modal>
    </PortalPage>
  );
}
