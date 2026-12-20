import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import { useNavigate } from 'react-router-dom';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Pill from '../../components/ops/Pill';
import { vendorIn } from '../../services/logisticsApi';
import { formatDate } from '../../utils/format';

/** The vendor's shipments of stock to Martify warehouses. */
export default function VendorInboundPage() {
  usePageTitle('Inbound Shipments');
  const navigate = useNavigate();
  const { query, setPage } = usePaged(vendorIn.list);
  return (
    <PortalPage title="Inbound shipments" description="Stock you send to a Martify warehouse. We receive it, count it and put it on sale." actions={<Button to="/vendor/inbound-shipments/new" icon="add">New shipment</Button>}>
      <ServerTable query={query} onPage={setPage} onRowClick={(s) => navigate(`/vendor/inbound-shipments/${s.id}`)} empty="No shipments yet" emptyText="Create a shipment before you send stock, so the warehouse knows what to expect."
        columns={[
          { key: 'reference', header: 'Shipment', render: (s) => <span className="font-medium text-primary">{s.reference}</span> },
          { key: 'warehouse', header: 'Warehouse', render: (s) => s.warehouse.name },
          { key: 'units', header: 'Units', align: 'right', render: (s) => `${s.totals.received + s.totals.damaged} of ${s.totals.expected}` },
          { key: 'expectedAt', header: 'Expected', render: (s) => (s.expectedAt ? formatDate(s.expectedAt) : '–') },
          { key: 'status', header: 'Status', render: (s) => <Pill code={s.status} /> },
        ]} />
    </PortalPage>
  );
}
