import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Icon from '../../components/ui/Icon';
import { getPayments, verifyPayment } from '../../services/adminApi';
import { formatDateTime, formatRand } from '../../utils/format';

/**
 * Payments & PayFast log (Stitch "Payments & Gateway Logs"). An order counts as paid
 * only after the server confirms it with PayFast (ITN) and the amount matches.
 */
export default function AdminPaymentsPage() {
  usePageTitle('Payments');
  const { data, loading, reload } = useAsync(() => getPayments(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const p = data?.find((x) => x.id === openId);

  const columns = [
    { key: 'id', header: 'Reference', render: (x) => <span className="tabular-nums">{x.id}</span> },
    { key: 'orderId', header: 'Order', render: (x) => <span className="tabular-nums">#{x.orderId}</span> },
    { key: 'at', header: 'Time', render: (x) => <span className="tabular-nums text-logo-slate whitespace-nowrap">{formatDateTime(x.at)}</span> },
    { key: 'method', header: 'Method' },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
    { key: 'fee', header: 'PayFast fee', align: 'right', render: (x) => (x.fee ? formatRand(x.fee) : '—') },
    { key: 'amount', header: 'Amount', align: 'right', render: (x) => formatRand(x.amount) },
  ];

  return (
    <PortalPage title="Payments" description="PayFast and wallet payments. Fees shown are placeholders until the PayFast account terms are confirmed.">
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(x) => setOpenId(x.id)} searchText={(x) => `${x.id} ${x.orderId} ${x.customer}`} searchPlaceholder="Reference, order or customer"
        filters={[
          { value: 'all', label: 'All' },
          { value: 'check', label: 'To check', test: (x) => ['Amount mismatch', 'Awaiting ITN'].includes(x.status) },
          { value: 'failed', label: 'Failed', test: (x) => x.status === 'Failed' },
          { value: 'refunded', label: 'Refunded', test: (x) => x.status === 'Refunded' },
        ]} />
      <Drawer padded open={Boolean(p)} onClose={() => setOpenId(null)} title={p?.id ?? ''}
        footer={p && ['Awaiting ITN', 'Amount mismatch'].includes(p.status) && <Button block icon="sync" loading={busy === 'v'} onClick={async () => { if (await run('v', () => verifyPayment(p.id), 'Checked with PayFast.')) reload(); }}>Re-check with PayFast</Button>}>
        {p && (
          <div className="space-y-lg">
            <StatusBadge status={p.status} />
            <p className="flex items-center gap-sm font-body text-body-sm"><Icon name={p.verified ? 'verified' : 'gpp_maybe'} className={p.verified ? 'text-success' : 'text-error'} />{p.verified ? 'Confirmed server-to-server with PayFast' : 'Not confirmed with PayFast. The order stays unpaid.'}</p>
            {p.note && <p className="rounded-md bg-muted p-md font-body text-body-sm">{p.note}</p>}
            <DetailList items={[['Order', `#${p.orderId}`], ['Customer', p.customer], ['Method', p.method], ['Time', formatDateTime(p.at)], ['Amount', formatRand(p.amount)], ['PayFast fee (Martify pays)', p.fee ? formatRand(p.fee) : '—']]} />
          </div>
        )}
      </Drawer>
    </PortalPage>
  );
}
