import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { advancePayout, approveAllVerified, getPayouts } from '../../services/adminApi';
import { formatDateTime, formatRand } from '../../utils/format';

/**
 * Payout requests (Stitch "Payout Requests"): Requested → Approved → Paid. Unverified
 * bank accounts are held. Releasing needs a second confirmation.
 */
export default function AdminPayoutsPage() {
  usePageTitle('Payouts');
  const { data, loading, reload } = useAsync(() => getPayouts(), []);
  const [run, busy] = useAction();
  const [release, setRelease] = useState(null);
  const approvedTotal = (data ?? []).filter((p) => p.status === 'Approved').reduce((s, p) => s + p.amount, 0);

  const move = async (p, to, msg) => { if (await run(p.id + to, () => advancePayout(p.id, to), msg)) { setRelease(null); reload(); } };

  const columns = [
    { key: 'id', header: 'Payout', render: (p) => <div><p className="tabular-nums">{p.id}</p><p className="font-label text-label text-logo-slate">{formatDateTime(p.requestedAt)}</p></div> },
    { key: 'holder', header: 'Recipient', render: (p) => <div><p className="text-on-surface">{p.holder}</p><p className="font-label text-label text-logo-slate">{p.type}</p></div> },
    { key: 'bank', header: 'Bank account', render: (p) => <span className="whitespace-nowrap">{p.bank} {p.bankVerified ? <Badge tone="success" size="sm">Verified</Badge> : <Badge tone="danger" size="sm">Not verified</Badge>}</span> },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} size="sm" /> },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => formatRand(p.amount) },
    { key: 'act', header: '', sort: false, render: (p) => (
      <span className="flex justify-end gap-xs whitespace-nowrap">
        {p.status === 'Requested' && <Button size="sm" variant="secondary" disabled={!p.bankVerified} loading={busy === `${p.id}Approved`} onClick={() => move(p, 'Approved', 'Payout approved.')}>Approve</Button>}
        {p.status === 'Approved' && <Button size="sm" onClick={() => setRelease(p)}>Release</Button>}
        {['Requested', 'On hold'].includes(p.status) && <Button size="sm" variant="ghost" loading={busy === `${p.id}Rejected`} onClick={() => move(p, 'Rejected', 'Payout rejected; the money stays in the wallet.')}>Reject</Button>}
        {p.status === 'Paid' && <Button size="sm" variant="ghost" icon="receipt_long" onClick={() => window.print()}>Receipt</Button>}
      </span>
    ) },
  ];

  return (
    <PortalPage title="Payouts" description={`Weekly payouts to verified bank accounts. ${formatRand(approvedTotal)} approved and ready to release.`}
      actions={<Button icon="done_all" loading={busy === 'all'} onClick={async () => { if (await run('all', () => approveAllVerified(), (n) => `${n} payouts approved.`)) reload(); }}>Approve all verified</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={loading} minWidth={860} searchText={(p) => `${p.id} ${p.holder}`} searchPlaceholder="Payout or recipient"
        filters={[
          { value: 'Requested', label: 'Requested', test: (p) => p.status === 'Requested' },
          { value: 'Approved', label: 'Approved', test: (p) => p.status === 'Approved' },
          { value: 'hold', label: 'On hold', test: (p) => p.status === 'On hold' },
          { value: 'Paid', label: 'Paid', test: (p) => p.status === 'Paid' },
          { value: 'all', label: 'All' },
        ]} />
      <Modal open={Boolean(release)} onClose={() => setRelease(null)} title="Release this payout?" size="sm">
        {release && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm">Send <strong className="tabular-nums">{formatRand(release.amount)}</strong> to {release.holder}, {release.bank}. This cannot be undone from Martify.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setRelease(null)}>Cancel</Button><Button loading={busy === `${release.id}Paid`} onClick={() => move(release, 'Paid', 'Payout released.')}>Release payout</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
