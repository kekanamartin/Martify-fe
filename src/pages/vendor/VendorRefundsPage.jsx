import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import { RefundsTable } from '../../components/finance/FinanceBits';
import { vendorFin } from '../../services/financeApi';

/** Refunds on this vendor's orders. The vendor's share is taken from their balance and the commission on those items is given back. */
export default function VendorRefundsPage() {
  usePageTitle('Refunds');
  const query = useAsync(() => vendorFin.refunds(), []);
  return (
    <PortalPage title="Refunds" description="Refunds on your orders after returns and cancellations. If a payout was already made, the amount is taken off your next payout.">
      <AsyncState query={query}>{(r) => <RefundsTable items={r.items} showShare />}</AsyncState>
    </PortalPage>
  );
}
