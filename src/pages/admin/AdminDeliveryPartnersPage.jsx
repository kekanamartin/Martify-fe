import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import OpsList from '../../components/ops/OpsList';
import { adminLogistics } from '../../services/logisticsApi';

/** Admin › Drivers: active delivery partners who can be assigned to courier tasks. */
export default function AdminDeliveryPartnersPage() {
  usePageTitle('Drivers');
  const query = useAsync(() => adminLogistics.drivers(), []);
  return (
    <PortalPage title="Drivers" description="Active delivery partners. Assign them to a courier task under Shipments. Driver accounts are created under Staff & Permissions.">
      <OpsList query={query} empty="No active drivers" emptyText="Add a driver account under Staff & Permissions." emptyIcon="two_wheeler"
        columns={[
          { key: 'name', header: 'Name', render: (d) => <span className="font-medium">{d.name}</span> },
          { key: 'email', header: 'Email' },
          { key: 'company', header: 'Company', render: (d) => d.company || '–' },
          { key: 'vehicle', header: 'Vehicle', render: (d) => d.vehicle || '–' },
        ]} />
    </PortalPage>
  );
}
