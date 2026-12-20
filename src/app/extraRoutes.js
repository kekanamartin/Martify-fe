import { lazy } from 'react';

/**
 * Hand-added routes that have no Stitch screen of their own (they reuse a page).
 * Kept apart from routeManifest.js, which scripts/stitch_to_jsx.py regenerates.
 */
export const extraRoutes = [
  { path: '/admin/settings', group: 'admin', slug: 'admin-commercial-settings', Component: lazy(() => import('../pages/admin/AdminSettingsPage.jsx')) },
  { path: '/vendor/products/:productId/edit', group: 'vendor', slug: 'vendor-edit-product', Component: lazy(() => import('../pages/vendor/VendorProductFormPage.jsx')) },
  { path: '/warehouse/manifests', group: 'warehouse', slug: 'warehouse-manifests', Component: lazy(() => import('../pages/warehouse/WarehouseManifestsPage.jsx')) },
  { path: '/vendor/inbound-shipments', group: 'vendor', slug: 'vendor-inbound-shipments', Component: lazy(() => import('../pages/vendor/VendorInboundPage.jsx')) },
  { path: '/vendor/inbound-shipments/new', group: 'vendor', slug: 'vendor-inbound-new', Component: lazy(() => import('../pages/vendor/VendorInboundNewPage.jsx')) },
  { path: '/vendor/inbound-shipments/:id', group: 'vendor', slug: 'vendor-inbound-detail', Component: lazy(() => import('../pages/vendor/VendorInboundDetailPage.jsx')) },
  { path: '/vendor/warehouses', group: 'vendor', slug: 'vendor-warehouses', Component: lazy(() => import('../pages/vendor/VendorWarehousesPage.jsx')) },
  { path: '/admin/logistics', group: 'admin', slug: 'admin-logistics-dashboard', Component: lazy(() => import('../pages/admin/AdminLogisticsPage.jsx')) },
  { path: '/admin/transfers', group: 'admin', slug: 'admin-transfers', Component: lazy(() => import('../pages/admin/AdminTransfersPage.jsx')) },
  { path: '/admin/shipday', group: 'admin', slug: 'admin-shipday', Component: lazy(() => import('../pages/admin/AdminShipdayPage.jsx')) },
  { path: '/delivery/task/:id', group: 'delivery', slug: 'delivery-task', Component: lazy(() => import('../pages/delivery/DeliveryTaskPage.jsx')) },
];
