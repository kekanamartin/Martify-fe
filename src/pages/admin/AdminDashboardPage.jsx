import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getDashboard } from '../../services/adminLive';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate, formatDateTime } from '../../utils/format';

/**
 * Admin dashboard (Stitch "Admin Dashboard Overview"). Module 1 shows vendors,
 * products, customers, staff and warehouses; sales, orders and money tiles are added
 * with checkout (Module 2) and wallets (Module 4).
 */
export default function AdminDashboardPage() {
  usePageTitle('Admin Dashboard');
  const { user } = useAuth();
  const { data, loading } = useAsync(() => getDashboard(), []);

  const tiles = data && [
    { icon: 'store', label: 'Active vendors', value: data.vendors.APPROVED ?? 0, hint: `${data.vendors.PENDING ?? 0} awaiting approval`, to: '/admin/vendors' },
    { icon: 'inventory_2', label: 'Live products', value: data.products.PUBLISHED ?? 0, hint: `${data.products.PENDING_REVIEW ?? 0} to review`, to: '/admin/products' },
    { icon: 'group', label: 'Registered customers', value: data.customers, to: '/admin/customers' },
    { icon: 'badge', label: 'Staff accounts', value: data.staff, to: '/admin/staff' },
    { icon: 'warehouse', label: 'Active warehouses', value: data.activeWarehouses, hint: 'of 9 provinces', to: '/admin/warehouses' },
  ];

  const queue = data && [
    can(user, ['vendors.read']) && { to: '/admin/vendors', icon: 'how_to_reg', label: 'Vendor applications', n: data.vendors.PENDING ?? 0 },
    can(user, ['products.read']) && { to: '/admin/products', icon: 'inventory_2', label: 'Products to approve', n: data.products.PENDING_REVIEW ?? 0 },
  ].filter(Boolean);

  return (
    <PortalPage title="Marketplace overview" description={`Signed in as ${user.roleNames.join(', ')}. All figures are live.`}>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-md">
        {loading || !data ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-28" />) : tiles.map((t, i) => <StatCard key={t.label} index={i} {...t} />)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-lg">
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Waiting for you</h2>
          {loading || !data ? <Skeleton className="h-32" /> : (
            <ul className="space-y-xs">
              {queue.map((q) => (
                <li key={q.to}>
                  <Link to={q.to} className="flex items-center gap-md rounded px-md py-sm min-h-[44px] hover:bg-muted">
                    <Icon name={q.icon} className="text-title-md text-primary" />
                    <span className="flex-1 font-body text-body-sm">{q.label}</span>
                    <span className="font-title text-body-medium tabular-nums">{q.n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data?.pendingVendors?.length > 0 && (
            <div className="mt-lg">
              <p className="font-label text-label text-logo-slate mb-xs">Oldest applications</p>
              <ul className="divide-y divide-border font-body text-body-sm">
                {data.pendingVendors.map((v) => (
                  <li key={v.id} className="py-xs flex justify-between gap-md">
                    <Link to={`/admin/vendors?open=${v.id}`} className="text-primary hover:underline truncate">{v.businessName}</Link>
                    <span className="text-logo-slate tabular-nums shrink-0">{formatDate(v.submittedAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="xl:col-span-2 bg-surface border border-border rounded-md p-lg sm:p-xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Recent administrative activity</h2>
          {loading || !data ? <Skeleton className="h-48" /> : data.recentActivity.length === 0 ? <p className="font-body text-body-sm text-logo-slate">Nothing recorded yet.</p> : (
            <ul className="divide-y divide-border font-body text-body-sm">
              {data.recentActivity.map((a) => (
                <li key={a.id} className="py-sm flex flex-wrap gap-x-md gap-y-xs">
                  <span className="tabular-nums text-logo-slate">{formatDateTime(a.createdAt)}</span>
                  <span className="text-on-surface">{a.actorEmail}</span>
                  <span>{a.action}</span>
                  <span className="text-logo-slate">{a.entityType}</span>
                </li>
              ))}
            </ul>
          )}
          {can(user, ['audit.read']) && <Link to="/admin/audit-logs" className="inline-block mt-md font-navigation text-navigation text-primary hover:underline">Open the audit log</Link>}
          <p className="mt-md font-body text-body-sm text-logo-slate">Sales, orders, settlements and Retail Point figures appear here once checkout, logistics and wallets are built (Modules 2 to 4).</p>
        </section>
      </div>
    </PortalPage>
  );
}
