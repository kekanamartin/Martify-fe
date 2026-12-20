/**
 * Which signed-in users may open each portal, and where each role lands after
 * signing in. The API enforces the same rules on every endpoint; this only keeps
 * people out of screens they cannot use.
 */

/** Permission needed to open a portal (any one of the list). */
export const PORTAL_ACCESS = {
  account: ['account.self'],
  vendor: ['vendor.portal'],
  admin: ['admin.dashboard', 'vendors.read', 'products.read', 'staff.read', 'audit.read', 'settings.read', 'website.manage', 'orders.read', 'payments.read', 'reports.read', 'support.manage', 'reviews.moderate', 'promotions.manage', 'retailpoints.manage', 'notifications.manage'],
  warehouse: ['warehouse.portal'],
  dc: ['dc.portal'],
  retail: ['retailpoint.portal'],
  delivery: ['delivery.portal'],
  shared: null, // any signed-in user
};

/** Admin sidebar items and the permission each needs (items not listed are Module 2+ previews). */
export const ADMIN_ITEM_ACCESS = {
  '/admin': ['admin.dashboard'],
  '/admin/customers': ['customers.read'],
  '/admin/products': ['products.read'],
  '/admin/categories': ['catalogue.manage'],
  '/admin/brands': ['catalogue.manage'],
  '/admin/vendors': ['vendors.read'],
  '/admin/warehouses': ['warehouses.read'],
  '/admin/commissions': ['settings.read'],
  '/admin/settings': ['settings.read'],
  '/admin/staff': ['staff.read', 'staff.manage'],
  '/admin/website-settings': ['website.manage'],
  '/admin/audit-logs': ['audit.read'],
  '/admin/orders': ['orders.read'],
  '/admin/payments': ['payments.read'],
  '/admin/promotions': ['promotions.manage'],
  '/admin/reviews': ['reviews.moderate'],
  '/admin/support': ['support.manage'],
  '/admin/notification-templates': ['notifications.manage'],
  '/admin/retail-points': ['retailpoints.manage'],
  '/admin/reports': ['reports.read'],
};

export const can = (user, perms) => !perms || perms.length === 0 || Boolean(user?.permissions?.some((p) => perms.includes(p)));

/** Landing page for a user after sign-in. */
export function homeFor(user) {
  if (!user) return '/login';
  const r = user.roles ?? [];
  if (r.some((x) => ['SUPER_ADMIN', 'MARKETPLACE_ADMIN', 'FINANCE_ADMIN'].includes(x))) return '/admin';
  if (r.includes('WAREHOUSE_MANAGER')) return '/warehouse';
  if (r.includes('DC_MANAGER')) return '/dc';
  if (r.includes('RETAIL_POINT_OPERATOR')) return '/retail-point';
  if (r.includes('DELIVERY_PARTNER')) return '/delivery';
  if (r.includes('VENDOR')) return user.vendor?.status === 'APPROVED' ? '/vendor' : '/vendor/pending';
  return '/account';
}
