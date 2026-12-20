import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import SalesReport from '../../components/portal/SalesReport';
import { shopApi } from '../../services/shopApi';
import { getVendors } from '../../services/adminLive';

/** Admin › Sales report: all vendors, date range, grouping and CSV download. */
export default function AdminReportsPage() {
  usePageTitle('Reports');
  const vendors = useAsync(() => getVendors(), []);
  return (
    <PortalPage title="Sales report" description="Paid parcels only. Cancelled units and unpaid orders are left out.">
      <SalesReport load={shopApi.adminReport} downloadCsv={shopApi.adminReportCsv} showVendor vendors={vendors.data ?? []} />
    </PortalPage>
  );
}
