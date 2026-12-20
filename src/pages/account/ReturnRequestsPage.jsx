import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import AccountPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Pill from '../../components/ops/Pill';
import { customerLogistics } from '../../services/logisticsApi';
import { label } from '../../components/ops/status';
import { formatDate } from '../../utils/format';

/** Account › My Returns. */
export default function ReturnRequestsPage() {
  usePageTitle('My Returns');
  const navigate = useNavigate();
  const { query, setPage } = usePaged(customerLogistics.returns, {}, 10);
  return (
    <AccountPage title="My returns" description="Items you asked to send back." crumbs={[{ label: 'Account', to: '/account' }, { label: 'My returns' }]} actions={<Button variant="secondary" to="/account/orders">Go to my orders</Button>}>
      <ServerTable query={query} onPage={setPage} onRowClick={(r) => navigate(`/account/returns/${r.reference}`)} empty="You have no returns" emptyText="To return an item, open the order and choose “Return an item” on the parcel." emptyIcon="assignment_return"
        columns={[
          { key: 'reference', header: 'Return', render: (r) => <span><span className="font-medium text-primary">{r.reference}</span><span className="block font-label text-label text-logo-slate">Order {r.orderNumber}</span></span> },
          { key: 'reason', header: 'Reason', render: (r) => label(r.reason) },
          { key: 'items', header: 'Items', align: 'right', render: (r) => r.items.reduce((n, i) => n + i.quantity, 0) },
          { key: 'at', header: 'Asked', render: (r) => formatDate(r.requestedAt) },
          { key: 'status', header: 'Status', render: (r) => <Pill code={r.status} /> },
        ]} />
    </AccountPage>
  );
}
