import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ReportsHub from '../../components/finance/ReportsHub';

/** A vendor's own reports: sales, commission, refunds and stock. Only this vendor's figures are ever shown. */
export default function VendorReportsHubPage() {
  usePageTitle('Business reports');
  return (
    <PortalPage title="Business reports" description="Your sales, commission, refunds and stock, with CSV and Excel downloads.">
      <ReportsHub scope="vendor" />
    </PortalPage>
  );
}
