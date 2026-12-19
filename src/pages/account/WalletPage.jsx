import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getWallet } from '../../services/accountApi';
import { cx, formatDate, formatRand } from '../../utils/format';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
];

/** Martify Wallet balance and transaction history (Stitch "Wallet Balance & History"). */
export default function WalletPage() {
  usePageTitle('Martify Wallet');
  const { data, loading } = useAsync(() => getWallet(), []);
  const [filter, setFilter] = useState('all');
  const tx = (data?.transactions ?? []).filter((t) => filter === 'all' || (filter === 'in' ? t.amount > 0 : t.amount < 0));

  return (
    <AccountPage
      title="Martify Wallet"
      description="Refunds land here instantly and you can spend the credit at checkout."
      actions={data?.topUpEnabled && <Button icon="add" to="/account/wallet/top-up">Top up wallet</Button>}
    >
      {loading || !data ? (
        <Skeleton className="h-40" />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-lg items-end rounded-md bg-secondary text-on-secondary p-xl sm:p-2xl animate-rise-in">
          <div>
            <p className="font-label text-label opacity-80 mb-xs">Available credit</p>
            <p className="font-display text-hero-display tabular-nums">{formatRand(data.balance)}</p>
            <p className="font-body text-body-sm opacity-85 mt-sm">
              {data.pending > 0 ? `${formatRand(data.pending)} pending from returns being inspected. ` : ''}Tick “Use my Martify Wallet credit” at checkout to spend it.
            </p>
          </div>
          <div className="flex flex-col gap-sm md:items-end">
            <Button variant="inverse" icon="shopping_bag" to="/shop">Spend credit</Button>
            {!data.topUpEnabled && <p className="font-label text-label opacity-75 md:text-right max-w-[220px]">Adding money to your wallet is coming soon.</p>}
          </div>
        </section>
      )}

      <section className="bg-surface border border-border rounded-md overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-md px-lg pt-md">
          <h2 className="font-title text-title-md text-on-surface">Transaction history</h2>
          <Tabs tabs={FILTERS} value={filter} onChange={setFilter} />
        </header>
        {loading ? (
          <div className="p-lg"><Skeleton className="h-24" /></div>
        ) : tx.length === 0 ? (
          <EmptyState icon="account_balance_wallet" title="No transactions" />
        ) : (
          <ul className="divide-y divide-border">
            {tx.map((t) => (
              <li key={t.id} className="flex items-center gap-md px-lg py-md">
                <span className={cx('w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0', t.amount > 0 ? 'bg-[#E7F5EE] text-success' : 'bg-muted text-primary')}>
                  <Icon name={t.amount > 0 ? 'south_west' : 'north_east'} className="text-title-md" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-body-sm text-on-surface truncate">{t.description}</p>
                  <p className="font-label text-label text-logo-slate">{formatDate(t.at)} · {t.type} · {t.id}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={cx('font-body text-body-medium tabular-nums', t.amount > 0 ? 'text-success' : 'text-on-surface')}>{t.amount > 0 ? '+' : '−'}{formatRand(Math.abs(t.amount))}</p>
                  <p className="font-label text-label text-logo-slate tabular-nums">Bal. {formatRand(t.balance)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="font-label text-label text-logo-slate">Wallet deposits can't be refunded or transferred. Maximum balance {formatRand(data?.maxBalance ?? 20000)}.</p>
    </AccountPage>
  );
}
