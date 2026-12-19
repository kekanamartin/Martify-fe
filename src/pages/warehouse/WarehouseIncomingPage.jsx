import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import { getAsns } from '../../services/opsApi';
import { formatDate, plural } from '../../utils/format';

/** Incoming vendor stock (Stitch "Incoming Stock"): deliveries vendors booked with "Send stock to warehouse". */
export default function WarehouseIncomingPage() {
  usePageTitle('Incoming Stock');
  const navigate = useNavigate();
  const { data } = useAsync(() => getAsns(), []);
  const open = (a) => navigate(`/warehouse/receiving?asn=${a.id}`);
  const columns = [
    { key: 'id', header: 'Delivery', render: (a) => <span className="text-on-surface tabular-nums">{a.id}</span> },
    { key: 'vendor', header: 'Vendor', render: (a) => a.vendor },
    { key: 'expectedAt', header: 'Expected', render: (a) => <span className="tabular-nums">{formatDate(a.expectedAt)}</span> },
    { key: 'dock', header: 'Dock', render: (a) => a.dock },
    { key: 'units', header: 'Units', align: 'right', sort: (a) => a.lines.reduce((s, l) => s + l.expected, 0), render: (a) => <span className="tabular-nums">{a.lines.reduce((s, l) => s + l.expected, 0)} <span className="text-logo-slate">· {plural(a.lines.length, 'product')}</span></span> },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (a) => !a.status.startsWith('Received') && <Button size="sm" variant={a.status === 'Booked' ? 'ghost' : 'primary'} onClick={(e) => { e.stopPropagation(); open(a); }}>{a.status === 'Booked' ? 'View' : 'Receive'}</Button> },
  ];
  return (
    <PortalPage title="Incoming stock" description="Deliveries booked by vendors. Each one lists the products and quantities the vendor says they are sending.">
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={760} onRowClick={open} searchText={(a) => `${a.id} ${a.vendor}`} searchPlaceholder="Delivery or vendor"
        filters={[
          { value: 'open', label: 'To receive', test: (a) => !a.status.startsWith('Received') },
          { value: 'done', label: 'Received', test: (a) => a.status.startsWith('Received') },
          { value: 'all', label: 'All' },
        ]} />
    </PortalPage>
  );
}
