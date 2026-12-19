import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Button from '../../components/ui/Button';
import { getRpTransactions } from '../../services/opsApi';
import { downloadCsv } from '../../utils/csv';
import { formatDateTime, formatRand } from '../../utils/format';

/** Daily desk log (Stitch "Daily Desk Transactions"). Martify has no cash on delivery, so no cash is handled here. */
export default function RetailTransactionsPage() {
  usePageTitle('Daily Transactions');
  const { data } = useAsync(() => getRpTransactions(), []);
  const columns = [
    { key: 'at', header: 'Time', render: (t) => <span className="tabular-nums">{formatDateTime(t.at)}</span> },
    { key: 'type', header: 'What', render: (t) => <span className="text-on-surface">{t.type}</span> },
    { key: 'ref', header: 'Reference', render: (t) => <span className="tabular-nums">{t.ref}</span> },
    { key: 'staff', header: 'Staff', render: (t) => t.staff },
    { key: 'commission', header: 'Earned', align: 'right', render: (t) => <span className="tabular-nums">{t.commission ? formatRand(t.commission) : '—'}</span> },
  ];
  return (
    <PortalPage title="Daily transactions" description="Every check-in, collection and return at this desk. No cash is taken: all orders are paid online."
      actions={<Button variant="secondary" icon="download" disabled={!data} onClick={() => downloadCsv('rp-04-desk-log.csv', [['Time', 'Type', 'Reference', 'Staff', 'Earned (R)'], ...data.map((t) => [t.at, t.type, t.ref, t.staff, t.commission])])}>Export CSV</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={680} searchText={(t) => `${t.type} ${t.ref} ${t.staff}`} searchPlaceholder="Type, reference or staff"
        filters={[{ value: 'all', label: 'All' }, { value: 'c', label: 'Collections', test: (t) => t.type === 'Collected' }, { value: 'r', label: 'Returns', test: (t) => t.type === 'Return accepted' }, { value: 'i', label: 'Check-ins', test: (t) => t.type === 'Parcel received' }]} />
    </PortalPage>
  );
}
