/**
 * Which signed-in users may open each portal, and where each role lands after
 * signing in. The API enforces the same rules on every endpoint; this only keeps
 * people out of screens they cannot use.
 */

/** Permission needed to open a portal (any one of the list). */
export const PORTAL_ACCESS = {
  account: ['account.self'],
  vendor: ['vendor.portal'],
  admin: ['admin.dashboard', 'vendors.read', 'products.read', 'staff.read', 'audit.read', 'settings.read', 'website.manage', 'orders.read', 'payments.read', 'reports.read', 'support.manage', 'reviews.moderate', 'promotions.manage', 'retailpoints.manage', 'notifications.manage', 'logistics.manage', 'returns.manage', 'finance.read'],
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
  '/admin/finance': ['finance.read'],
  '/admin/ledger': ['finance.read'],
  '/admin/refunds': ['finance.read'],
  '/admin/payouts': ['finance.read'],
  '/admin/wallets': ['finance.read'],
  '/admin/commissions': ['finance.read'],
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
  '/admin/logistics': ['logistics.manage'],
  '/admin/transfers': ['logistics.manage'],
  '/admin/shipments': ['logistics.manage'],
  '/admin/shipday': ['logistics.manage'],
  '/admin/delivery-partners': ['logistics.manage'],
  '/admin/distribution-centres': ['logistics.manage'],
  '/admin/inventory': ['reports.inventory', 'logistics.manage'],
  '/admin/returns': ['returns.manage', 'logistics.manage'],
  '/admin/reports': ['reports.read'],
  '/admin/reports/all': ['reports.read', 'finance.read'],
  '/admin/retention': ['privacy.manage'],
  '/admin/integrations': ['integrations.read'],
};

/** Pages inside the staff portals that need more than the portal permission. */
export const STAFF_PAGE_ACCESS = {
  '/warehouse/adjustments': ['warehouse.manage'],
  '/warehouse/receiving': ['warehouse.inbound'],
  '/warehouse/incoming': ['warehouse.inbound', 'warehouse.manage'],
  '/warehouse/picking': ['warehouse.fulfil'],
  '/warehouse/packing': ['warehouse.fulfil'],
  '/warehouse/dispatch': ['warehouse.fulfil'],
  '/warehouse/returns': ['warehouse.inbound'],
  '/warehouse/transfers': ['warehouse.manage', 'warehouse.inbound'],
  '/warehouse/reports': ['reports.inventory'],
  '/dc/reports': ['reports.inventory', 'dc.portal'],
  '/retail-point/earnings': ['earnings.self'],
  '/delivery/earnings': ['earnings.self'],
};

/** Permissions for a page: the exact entry, or the closest parent entry (so /admin/orders/123 follows /admin/orders). Unlisted pages need nothing extra. */
export function pageAccessFor(map, pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (map[clean]) return map[clean];
  const parent = Object.keys(map).filter((k) => k !== '/admin' && clean.startsWith(`${k}/`)).sort((a, b) => b.length - a.length)[0];
  return parent ? map[parent] : null;
}

export const can = (user, perms) => !perms || perms.length === 0 || Boolean(user?.permissions?.some((p) => perms.includes(p)));

/** Landing page for a user after sign-in. */
export function homeFor(user) {
  if (!user) return '/login';
  const r = user.roles ?? [];
  if (r.some((x) => ['SUPER_ADMIN', 'MARKETPLACE_ADMIN', 'FINANCE_ADMIN'].includes(x))) return '/admin';
  if (r.some((x) => ['WAREHOUSE_MANAGER', 'WAREHOUSE_PICKER', 'WAREHOUSE_RECEIVER'].includes(x))) return '/warehouse';
  if (r.includes('DC_MANAGER')) return '/dc';
  if (r.includes('RETAIL_POINT_OPERATOR')) return '/retail-point';
  if (r.includes('DELIVERY_PARTNER')) return '/delivery';
  if (r.includes('VENDOR')) return user.vendor?.status === 'APPROVED' ? '/vendor' : '/vendor/pending';
  return '/account';
}
