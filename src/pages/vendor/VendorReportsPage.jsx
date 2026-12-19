import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import SalesReport from '../../components/portal/SalesReport';
import { shopApi } from '../../services/shopApi';

/** Vendor › Sales reports: your own sales only, with a date range and CSV download. */
export default function VendorReportsPage() {
  usePageTitle('Sales Reports');
  return (
    <PortalPage title="Sales reports" description="How your products are selling. Only paid parcels count; cancelled units are taken out.">
      <SalesReport load={shopApi.vendorReport} downloadCsv={shopApi.vendorReportCsv} showCommission />
    </PortalPage>
  );
}
