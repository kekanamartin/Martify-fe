import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ReportViewer from '../../components/ops/ReportViewer';

/** Admin › Inventory reports: stock, movements, inbound shipments, transfers and Retail Point activity, with CSV download. */
export default function AdminInventoryPage() {
  usePageTitle('Inventory Reports');
  return (
    <PortalPage title="Inventory reports" description="Figures for every warehouse and Retail Point, from live scans.">
      <ReportViewer />
    </PortalPage>
  );
}
