import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ReportsHub from '../../components/finance/ReportsHub';

/** Business reports for staff: sales, stock, commissions, costs, refunds, payment reconciliation and profit, with CSV and Excel downloads. */
export default function AdminReportsHubPage() {
  usePageTitle('Business reports');
  return (
    <PortalPage title="Business reports" description="Every report shows how its total was checked against the records and the ledger.">
      <ReportsHub scope="admin" />
    </PortalPage>
  );
}
