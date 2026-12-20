import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { Balances, Statement } from '../../components/finance/FinanceBits';
import { wallet } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

/** Martify Wallet: refund credit and top-ups, usable at checkout (fully or together with PayFast). */
export default function WalletPage() {
  usePageTitle('Martify Wallet');
  const query = useAsync(() => wallet.summary(), []);
  return (
    <PortalPage
      title="Martify Wallet"
      description="Store credit for faster checkout."
      actions={<><Button variant="secondary" icon="currency_exchange" to="/account/refunds">Refund history</Button>{query.data?.topUp.enabled && <Button icon="add" to="/account/wallet/top-up">Top up</Button>}</>}
    >
      <AsyncState query={query}>
        {(w) => (
          <div className="space-y-xl">
            <Balances data={{ available: w.available, pending: 0, reserved: w.reserved }} pendingHint="Nothing is pending on a customer wallet" reservedHint="Held for an order you are paying for" availableHint="Ready to use at checkout" />
            <ul className="bg-muted rounded-md p-lg space-y-xs font-body text-body-sm text-logo-slate">
              {w.notices.map((n) => <li key={n} className="flex gap-sm"><Icon name="info" className="text-body shrink-0" />{n}</li>)}
              <li className="flex gap-sm"><Icon name="info" className="text-body shrink-0" />{w.topUp.enabled ? `Your wallet can hold up to ${formatRand(w.topUp.limit)}. You can add ${formatRand(w.topUp.room)} more.` : 'Adding money with PayFast is not switched on yet. Refund credit works already.'}</li>
            </ul>
            <section aria-labelledby="stmt" className="space-y-md">
              <h2 id="stmt" className="font-title text-title-md text-on-surface">Statement</h2>
              <Statement buckets={false} exportPath="/wallet/statement/export" load={(p) => wallet.statement({ ...p, bucket: 'AVAILABLE' })} />
            </section>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
