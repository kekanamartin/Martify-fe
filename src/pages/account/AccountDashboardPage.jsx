import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getAccountSummary } from '../../services/accountApi';
import { retailPointById } from '../../data/mockRetailPoints';
import { useAuth } from '../../context/AuthContext';
import { useSaved } from '../../context/SavedContext';
import { productById } from '../../data/mockProducts';
import { formatDate, formatRand } from '../../utils/format';

/** Account dashboard (Stitch "Account Dashboard"). */
export default function AccountDashboardPage() {
  usePageTitle('My Account');
  const { user } = useAuth();
  const { wishlist } = useSaved();
  const { data, loading } = useAsync(() => getAccountSummary(), []);
  const address = user?.addresses?.find((a) => a.isDefault);
  const drops = wishlist.filter((id) => productById[id]?.compareAt).length;
  const ready = data?.readyForCollection[0];
  const rp = ready && retailPointById[ready.retailPointId];

  return (
    <AccountPage
      title={`Welcome back, ${user?.firstName ?? 'there'}`}
      description="Your orders, Retail Point collections and Martify Wallet at a glance."
      actions={<Button variant="secondary" to="/shop">Continue shopping</Button>}
    >
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-md sm:gap-lg">
        {loading || !data ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard index={0} icon="package_2" label="Active orders" value={data.activeCount} hint={data.readyForCollection.length ? `${data.readyForCollection.length} ready to collect` : 'On the way'} to="/account/orders" />
            <StatCard index={1} icon="account_balance_wallet" label="Wallet balance" value={formatRand(data.walletBalance)} hint="Available store credit" to="/account/wallet" />
            <StatCard index={2} icon="favorite" label="Saved products" value={wishlist.length} hint={drops ? `${drops} on sale now` : 'No price drops yet'} to="/account/wishlist" />
            <StatCard index={3} icon="support_agent" label="Open tickets" value={data.openTickets} hint={data.activeReturns ? `${data.activeReturns} return in progress` : 'All quiet'} to="/account/tickets" />
          </>
        )}
      </div>

      {ready && rp && (
        <section className="rounded-md bg-primary text-on-primary p-lg sm:p-xl flex flex-col md:flex-row md:items-center justify-between gap-lg animate-rise-in">
          <div className="flex items-start gap-md">
            <span className="hidden sm:inline-flex w-14 h-14 rounded-md bg-on-primary/10 items-center justify-center shrink-0"><Icon name="qr_code_2" className="text-section-display" /></span>
            <div>
              <p className="font-label text-label opacity-80 mb-xs">Ready for collection · Order #{ready.id}</p>
              <p className="font-title text-title-md">{rp.name}</p>
              <p className="font-body text-body-sm opacity-90">{rp.address}</p>
              <p className="font-body text-body-sm mt-xs">Collection PIN <strong className="tabular-nums tracking-wider">{ready.collectionOtp?.replace(/(\d{3})(\d{3})/, '$1 $2')}</strong> · {rp.hours}</p>
            </div>
          </div>
          <Button variant="inverse" to={`/account/orders/${ready.id}/tracking`} iconRight="arrow_forward" className="shrink-0">View collection pass</Button>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
        <section className="xl:col-span-2 bg-surface border border-border rounded-md overflow-hidden">
          <header className="flex items-center justify-between gap-md px-lg py-md border-b border-border">
            <h2 className="font-title text-title-md text-on-surface">Recent orders</h2>
            <Link to="/account/orders" className="font-navigation text-navigation text-primary hover:underline">View all</Link>
          </header>
          {loading || !data ? (
            <div className="p-lg space-y-sm">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <ul className="divide-y divide-border">
              {data.orders.slice(0, 4).map((o) => (
                <li key={o.id}>
                  <Link to={`/account/orders/${o.id}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1.2fr_1fr_auto_auto] items-center gap-x-lg gap-y-xs px-lg py-md hover:bg-muted/50 transition-colors duration-state-change">
                    <span>
                      <span className="block font-body text-body-medium text-on-surface tabular-nums">#{o.id}</span>
                      <span className="block font-label text-label text-logo-slate">{formatDate(o.placedAt)}</span>
                    </span>
                    <span className="hidden sm:block font-body text-body-sm text-logo-slate">{o.fulfilment === 'retail-point' ? 'Retail Point' : 'Home delivery'}</span>
                    <span className="justify-self-end sm:justify-self-auto"><StatusBadge status={o.status} size="sm" /></span>
                    <span className="hidden sm:block font-body text-body-medium tabular-nums text-right">{formatRand(o.totals.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-lg">
          <section className="bg-surface border border-border rounded-md p-lg">
            <header className="flex items-center justify-between mb-sm">
              <h2 className="font-title text-body-medium text-on-surface">Default delivery address</h2>
              <Link to="/account/addresses" className="font-navigation text-navigation text-primary hover:underline">Manage</Link>
            </header>
            {address ? (
              <address className="not-italic font-body text-body-sm text-logo-slate">
                <span className="block text-on-surface">{address.recipient}</span>
                {address.line1}{address.line2 && `, ${address.line2}`}<br />{address.suburb}, {address.city}, {address.postalCode}
              </address>
            ) : (
              <p className="font-body text-body-sm text-logo-slate">No address saved yet.</p>
            )}
          </section>
          <section className="bg-surface border border-border rounded-md p-lg">
            <h2 className="font-title text-body-medium text-on-surface mb-sm">Quick links</h2>
            <ul className="grid grid-cols-2 gap-sm">
              {[
                { to: '/account/returns/new', icon: 'assignment_return', label: 'Start a return' },
                { to: '/account/invoices', icon: 'receipt_long', label: 'Invoices' },
                { to: '/account/reviews', icon: 'rate_review', label: 'Write a review' },
                { to: '/account/tickets/new', icon: 'support_agent', label: 'Get help' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="flex flex-col items-start gap-xs rounded-md bg-muted p-md font-label text-label text-on-surface hover:text-primary transition-colors duration-state-change">
                    <Icon name={l.icon} className="text-title-md text-primary" />{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </AccountPage>
  );
}
