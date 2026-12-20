import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Icon from '../../components/ui/Icon';
import { getDashboard } from '../../services/adminLive';
import FigureTiles from '../../components/finance/FigureTiles';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate, formatDateTime, formatRand, plural } from '../../utils/format';

/** The tiles a role may see. The server only sends the sections that role is allowed to read. */
function tilesFor(d) {
  const tiles = [];
  if (d.sales) {
    tiles.push({ icon: 'payments', label: 'Sales today', value: formatRand(d.sales.today.netSales), hint: `${plural(d.sales.today.orders, 'order')}, ${plural(d.sales.today.parcels, 'parcel')}`, to: '/admin/reports' });
    tiles.push({ icon: 'trending_up', label: 'Sales, last 30 days', value: formatRand(d.sales.last30Days.netSales), hint: `${plural(d.sales.last30Days.orders, 'order')}, commission ${formatRand(d.sales.last30Days.commission)}`, to: '/admin/reports' });
    tiles.push({ icon: 'local_shipping', label: 'Parcels in progress', value: d.sales.parcelsInProgress, hint: `${d.sales.awaitingVendor} waiting for vendors, ${d.sales.warehouseToPick} to pick`, to: '/admin/orders' });
  }
  if (d.payments) tiles.push({ icon: 'credit_card', label: 'Failed payments, 7 days', value: d.payments.failedLast7Days, hint: `${d.payments.refundsToCheck} refunds to check`, to: '/admin/payments' });
  if (d.vendors) tiles.push({ icon: 'store', label: 'Active vendors', value: d.vendors.APPROVED ?? 0, hint: `${d.vendors.PENDING ?? 0} awaiting approval`, to: '/admin/vendors' });
  if (d.products) tiles.push({ icon: 'inventory_2', label: 'Live products', value: d.products.PUBLISHED ?? 0, hint: `${d.products.PENDING_REVIEW ?? 0} to review`, to: '/admin/products' });
  if (d.customers != null) tiles.push({ icon: 'group', label: 'Registered customers', value: d.customers, to: '/admin/customers' });
  if (d.staff != null) tiles.push({ icon: 'badge', label: 'Staff accounts', value: d.staff, to: '/admin/staff' });
  if (d.activeWarehouses != null) tiles.push({ icon: 'warehouse', label: 'Active warehouses', value: d.activeWarehouses, hint: 'of 9 provinces', to: '/admin/warehouses' });
  return tiles;
}

function queueFor(d) {
  return [
    d.vendors && { to: '/admin/vendors', icon: 'how_to_reg', label: 'Vendor applications', n: d.vendors.PENDING ?? 0 },
    d.products && { to: '/admin/products', icon: 'inventory_2', label: 'Products to approve', n: d.products.PENDING_REVIEW ?? 0 },
    d.reviewsWaiting != null && { to: '/admin/reviews', icon: 'rate_review', label: 'Reviews to moderate', n: d.reviewsWaiting },
    d.openTickets != null && { to: '/admin/support', icon: 'support_agent', label: 'Open support tickets', n: d.openTickets },
    d.sales && { to: '/admin/orders', icon: 'shopping_cart', label: 'Parcels waiting for vendors', n: d.sales.awaitingVendor },
  ].filter(Boolean);
}

/** Admin dashboard (Stitch "Admin Dashboard Overview"): real figures, only for what the signed-in role may see. */
export default function AdminDashboardPage() {
  usePageTitle('Admin Dashboard');
  const { user } = useAuth();
  const query = useAsync(() => getDashboard(), []);

  return (
    <PortalPage title="Marketplace overview" description={`Signed in as ${user.roleNames.join(', ')}. All figures are live.`}>
      <AsyncState query={query} rows={5}>
        {(d) => {
          const tiles = tilesFor(d);
          const queue = queueFor(d);
          return (
            <>
              {can(user, ['finance.read']) && <FigureTiles />}
              {tiles.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-md">
                  {tiles.map((t, i) => <StatCard key={t.label} index={i} {...t} />)}
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
                {(queue.length > 0 || d.pendingVendors?.length > 0) && (
                  <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
                    <h2 className="font-title text-title-md text-on-surface mb-md">Waiting for you</h2>
                    <ul className="space-y-xs">
                      {queue.map((q) => (
                        <li key={q.to + q.label}>
                          <Link to={q.to} className="flex items-center gap-md rounded px-md py-sm min-h-[44px] hover:bg-muted">
                            <Icon name={q.icon} className="text-title-md text-primary" />
                            <span className="flex-1 font-body text-body-sm">{q.label}</span>
                            <span className="font-title text-body-medium tabular-nums">{q.n}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {d.pendingVendors?.length > 0 && (
                      <div className="mt-lg">
                        <p className="font-label text-label text-logo-slate mb-xs">Oldest applications</p>
                        <ul className="divide-y divide-border font-body text-body-sm">
                          {d.pendingVendors.map((v) => (
                            <li key={v.id} className="py-xs flex justify-between gap-md">
                              <Link to={`/admin/vendors?open=${v.id}`} className="text-primary hover:underline truncate">{v.businessName}</Link>
                              <span className="text-logo-slate tabular-nums shrink-0">{formatDate(v.submittedAt)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                )}

                {d.recentActivity && (
                  <section className="xl:col-span-2 bg-surface border border-border rounded-md p-lg sm:p-xl">
                    <h2 className="font-title text-title-md text-on-surface mb-md">Recent administrative activity</h2>
                    {d.recentActivity.length === 0 ? <p className="font-body text-body-sm text-logo-slate">Nothing recorded yet.</p> : (
                      <ul className="divide-y divide-border font-body text-body-sm">
                        {d.recentActivity.map((a) => (
                          <li key={a.id} className="py-sm flex flex-wrap gap-x-md gap-y-xs">
                            <span className="tabular-nums text-logo-slate">{formatDateTime(a.createdAt)}</span>
                            <span className="text-on-surface">{a.actorEmail}</span>
                            <span>{a.action}</span>
                            <span className="text-logo-slate">{a.entityType}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to="/admin/audit-logs" className="inline-block mt-md font-navigation text-navigation text-primary hover:underline">Open the audit log</Link>
                  </section>
                )}
              </div>
            </>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
