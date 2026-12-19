import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import StatusBadge from '../../components/portal/StatusBadge';
import Skeleton from '../../components/ui/Skeleton';
import { getDriverWallet } from '../../services/opsApi';
import { cx, formatDateTime, formatRand } from '../../utils/format';

/** Driver earnings (Stitch "Courier Earnings & Wallet"). The per-delivery rate is a placeholder until the Shipday price list arrives. */
export default function DeliveryWalletPage() {
  usePageTitle('Earnings & Wallet');
  const { data } = useAsync(() => getDriverWallet(), []);
  return (
    <PortalPage title="Earnings" description="Martify pays weekly to your verified bank account.">
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
            <StatCard index={0} icon="account_balance_wallet" label="Available" value={formatRand(data.available)} hint="Paid in the next weekly payout" />
            <StatCard index={1} icon="hourglass_top" label="Pending" value={formatRand(data.pending)} hint="Today's deliveries" />
            <StatCard index={2} icon="local_shipping" label="Per delivery" value={formatRand(data.rate)} hint="Placeholder rate" />
          </div>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Activity</h2>
            <ul className="divide-y divide-border">
              {data.entries.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-sm px-lg py-md">
                  <div className="flex-1 min-w-0"><p className="font-body text-body-sm text-on-surface">{e.description}</p><p className="font-label text-label text-logo-slate tabular-nums">{formatDateTime(e.at)}</p></div>
                  <StatusBadge status={e.status} size="sm" />
                  <span className={cx('font-body text-body-medium tabular-nums w-28 text-right', e.amount < 0 && 'text-logo-slate')}>{e.amount < 0 ? '−' : ''}{formatRand(Math.abs(e.amount))}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </PortalPage>
  );
}
