import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ReportViewer from '../../components/ops/ReportViewer';

/** Warehouse reports from live scans: stock, movements, inbound shipments and transfers. CSV download. */
export default function WarehouseReportsPage() {
  usePageTitle('Reports');
  return (
    <PortalPage title="Reports" description="Figures for your warehouse, from live scans.">
      <ReportViewer names={['stock', 'movements', 'inbound', 'transfers']} />
    </PortalPage>
  );
}
