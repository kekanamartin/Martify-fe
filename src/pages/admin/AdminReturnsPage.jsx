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
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import { decideReturn, getAdminReturns } from '../../services/adminApi';
import { RETURN_STEPS } from '../../data/mockAccount';
import { cx, formatDateTime, formatRand } from '../../utils/format';

const DECLINE = ['Outside the return window', 'Item used or damaged by customer', 'Item not eligible for change-of-mind returns', 'Photos do not show a fault'];

/**
 * Returns & disputes (Stitch "Returns & Dispute Resolution"): authorise, then after DC
 * inspection refund the customer. The vendor wallet is debited unless the item was
 * damaged in transit (Martify's cost).
 */
export default function AdminReturnsPage() {
  usePageTitle('Returns');
  const { data, loading, reload } = useAsync(() => getAdminReturns(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [declining, setDeclining] = useState(false);
  const r = data?.find((x) => x.id === openId);
  const step = r ? RETURN_STEPS.indexOf(r.status) : -1;

  const decide = async (d, note) => {
    const msg = { authorise: 'Return authorised. The customer gets drop-off instructions.', decline: 'Return declined. The customer is emailed the reason.', refund: 'Refund issued to the original payment method.' }[d];
    if (await run(d, () => decideReturn(r.id, d, note), msg)) { setDeclining(false); reload(); }
  };

  const columns = [
    { key: 'id', header: 'Return', render: (x) => <span className="tabular-nums">{x.id}</span> },
    { key: 'orderId', header: 'Order', render: (x) => <span className="tabular-nums">#{x.orderId}</span> },
    { key: 'name', header: 'Item', render: (x) => <span className="max-w-[220px] truncate inline-block align-bottom">{x.name}</span> },
    { key: 'vendor', header: 'Vendor' },
    { key: 'reason', header: 'Reason', render: (x) => <span>{x.faulty && <Badge tone="danger" size="sm" className="mr-xs">Faulty</Badge>}<span className="text-logo-slate">{x.reason.split(' / ')[0]}</span></span> },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
    { key: 'amount', header: 'Amount', align: 'right', render: (x) => formatRand(x.amount) },
  ];

  return (
    <PortalPage title="Returns" description="Change of mind within 7 days, faulty goods within 6 months. Every refund links to the original order and payment.">
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(x) => setOpenId(x.id)} minWidth={900} searchText={(x) => `${x.id} ${x.orderId} ${x.customer} ${x.name} ${x.vendor}`} searchPlaceholder="Return, order, customer or vendor"
        filters={[
          { value: 'action', label: 'Needs action', test: (x) => ['Requested', 'Inspected'].includes(x.status) },
          { value: 'transit', label: 'In progress', test: (x) => ['Authorised', 'Dropped off', 'Received at DC'].includes(x.status) },
          { value: 'closed', label: 'Closed', test: (x) => ['Refunded', 'Declined'].includes(x.status) },
          { value: 'all', label: 'All' },
        ]} />
      <Drawer padded open={Boolean(r)} onClose={() => setOpenId(null)} title={r ? `${r.id} · ${r.vendor}` : ''} width="max-w-lg"
        footer={r && (
          <div className="flex flex-wrap justify-end gap-sm">
            {r.status === 'Requested' && <><Button variant="secondary" onClick={() => setDeclining(true)}>Decline</Button><Button loading={busy === 'authorise'} onClick={() => decide('authorise')}>Authorise return</Button></>}
            {r.status === 'Inspected' && <Button icon="currency_exchange" loading={busy === 'refund'} onClick={() => decide('refund')}>Approve full refund</Button>}
          </div>
        )}
      >
        {r && (
          <div className="space-y-lg">
            {r.status !== 'Declined' && (
              <ol className="grid grid-cols-6 gap-xs" aria-label="Return progress">
                {RETURN_STEPS.map((s, i) => <li key={s} title={s} aria-current={i === step ? 'step' : undefined} className={cx('h-1.5 rounded-full', i <= step ? 'bg-primary' : 'bg-border')}><span className="sr-only">{s}</span></li>)}
              </ol>
            )}
            <StatusBadge status={r.status} />
            <DetailList items={[['Customer', r.customer], ['Order', `#${r.orderId}`], ['Item', r.name], ['Amount', formatRand(r.amount)], ['Reason', r.reason], ['Photos', r.photos || 'None'], ['Return method', r.method], ['Requested', formatDateTime(r.requestedAt)], ['DC inspection', r.inspection ?? 'Not yet']]} />
            {r.status === 'Inspected' && (
              <p className="rounded-md bg-muted p-md font-body text-body-sm">
                {/damaged in transit/i.test(r.inspection ?? '') ? 'Damaged in transit: Martify carries the cost; the vendor is not debited.' : `The refund is debited from ${r.vendor}'s wallet.`} The vendor then chooses to restock or record it as damaged.
              </p>
            )}
            {r.status === 'Refunded' && r.debitVendor !== undefined && <p className="font-body text-body-sm text-logo-slate">{r.debitVendor ? 'Vendor wallet debited.' : 'Martify carried the cost.'}</p>}
          </div>
        )}
      </Drawer>
      <ReasonModal open={declining} onClose={() => setDeclining(false)} title="Decline this return?" description="The customer is emailed the reason and can reply through support." options={DECLINE} confirmLabel="Decline return" busy={busy === 'decline'} onConfirm={(n) => decide('decline', n)} />
    </PortalPage>
  );
}
