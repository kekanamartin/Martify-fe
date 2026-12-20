import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { Balances, Statement } from '../../components/finance/FinanceBits';
import { vendorFin } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

/** Vendor wallet: pending (earned, not released), available (ready to be paid) and reserved (in an approved payout). */
export default function VendorWalletPage() {
  usePageTitle('Wallet & Earnings');
  const query = useAsync(() => vendorFin.wallet(), []);
  return (
    <PortalPage title="Wallet & Earnings" description="Your share of each sale after Martify’s commission. Money is released 7 days after delivery." actions={<Button variant="secondary" icon="payments" to="/vendor/payouts">Payouts</Button>}>
      <AsyncState query={query}>
        {(w) => (
          <div className="space-y-xl">
            {!w.bankVerified && (
              <p role="status" className="flex gap-sm rounded-md bg-muted p-lg font-body text-body-sm text-on-surface"><Icon name="account_balance" className="text-title-md text-primary shrink-0" />Your bank account is not verified yet. Payouts wait until Martify Finance verifies it. Check your details under <a className="text-primary underline" href="/vendor/profile">Business Profile</a>.</p>
            )}
            <Balances data={w} pendingHint="Delivered less than 7 days ago" availableHint="Will be in the next payout" reservedHint="In a payout that is approved" />
            {w.nextPayout && <p className="font-body text-body-sm text-logo-slate">Next payout {w.nextPayout.reference}: {formatRand(w.nextPayout.net)} ({w.nextPayout.status === 'APPROVED' ? 'approved, waiting for the bank transfer' : 'waiting for review'}).</p>}
            <section className="space-y-md" aria-labelledby="stm"><h2 id="stm" className="font-title text-title-md text-on-surface">Statement</h2><Statement exportPath="/vendor/finance/statement/export" load={(p) => vendorFin.statement(p)} /></section>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
