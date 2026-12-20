import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { useSaved } from '../../context/SavedContext';
import { statusTone } from '../../utils/status';
import { formatDate, formatRand } from '../../utils/format';

const FINISHED = ['DELIVERED', 'COLLECTED_BY_CUSTOMER', 'CANCELLED', 'REFUNDED', 'PAYMENT_FAILED', 'RETURNED', 'PARTIALLY_RETURNED'];

/** Account dashboard: real counts and recent orders. A new customer sees zeros and empty states. */
export default function AccountDashboardPage() {
  usePageTitle('My Account');
  const { user } = useAuth();
  const { wishlistCount } = useSaved();
  const query = useAsync(async () => {
    const [orders, tickets, notes] = await Promise.all([shopApi.orders({ pageSize: 50 }), shopApi.tickets(), shopApi.notifications({ pageSize: 1 })]);
    return { orders, tickets: tickets.items, unread: notes.unread };
  }, []);

  return (
    <AccountPage
      title={`Welcome back, ${user?.firstName ?? 'there'}`}
      description="Your orders, tickets and saved products at a glance."
      actions={<Button variant="secondary" to="/shop">Continue shopping</Button>}
    >
      <AsyncState query={query} rows={4}>
        {(data) => {
          const active = data.orders.items.filter((o) => !FINISHED.includes(o.status) && o.paymentState === 'PAID');
          const openTickets = data.tickets.filter((t) => t.status !== 'CLOSED').length;
          const recent = data.orders.items.slice(0, 4);
          return (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-md sm:gap-lg">
                <StatCard index={0} icon="package_2" label="Active orders" value={active.length} hint={`${data.orders.total} ${data.orders.total === 1 ? 'order' : 'orders'} in total`} to="/account/orders" />
                <StatCard index={1} icon="favorite" label="Saved products" value={wishlistCount} hint="In your wishlist" to="/account/wishlist" />
                <StatCard index={2} icon="support_agent" label="Open tickets" value={openTickets} hint={data.tickets.length ? `${data.tickets.length} in total` : 'No tickets yet'} to="/account/tickets" />
                <StatCard index={3} icon="notifications" label="Unread notifications" value={data.unread} hint="Order and support updates" to="/account/notifications" />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
                <section className="xl:col-span-2 bg-surface border border-border rounded-md overflow-hidden">
                  <header className="flex items-center justify-between gap-md px-lg py-md border-b border-border">
                    <h2 className="font-title text-title-md text-on-surface">Recent orders</h2>
                    {recent.length > 0 && <Link to="/account/orders" className="font-navigation text-navigation text-primary hover:underline">View all</Link>}
                  </header>
                  {recent.length === 0 ? (
                    <div className="p-xl text-center">
                      <Icon name="receipt_long" className="text-section-display text-primary" />
                      <p className="font-title text-body-medium text-on-surface mt-sm">You have not placed an order yet</p>
                      <p className="font-body text-body-sm text-logo-slate mb-md">When you do, it will show up here.</p>
                      <Button to="/shop">Start shopping</Button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {recent.map((o) => (
                        <li key={o.orderNumber}>
                          <Link to={`/account/orders/${o.orderNumber}`} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1.2fr_1fr_auto_auto] items-center gap-x-lg gap-y-xs px-lg py-md hover:bg-muted/50 transition-colors duration-state-change">
                            <span>
                              <span className="block font-body text-body-medium text-on-surface tabular-nums">{o.orderNumber}</span>
                              <span className="block font-label text-label text-logo-slate">{formatDate(o.placedAt)}</span>
                            </span>
                            <span className="hidden sm:block font-body text-body-sm text-logo-slate">{o.deliveryMethod === 'RETAIL_POINT' ? 'Retail Point' : 'Home delivery'}</span>
                            <span className="justify-self-end sm:justify-self-auto"><Badge tone={statusTone(o.status)} size="sm">{o.statusLabel}</Badge></span>
                            <span className="hidden sm:block font-body text-body-medium tabular-nums text-right">{formatRand(o.total)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="bg-surface border border-border rounded-md p-lg">
                  <h2 className="font-title text-body-medium text-on-surface mb-sm">Quick links</h2>
                  <ul className="grid grid-cols-2 gap-sm">
                    {[
                      { to: '/account/addresses', icon: 'home', label: 'Delivery addresses' },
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
            </>
          );
        }}
      </AsyncState>
    </AccountPage>
  );
}
