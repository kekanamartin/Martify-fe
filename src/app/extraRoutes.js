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
  // Module 4A: money
  { path: '/admin/finance', group: 'admin', slug: 'admin-finance', Component: lazy(() => import('../pages/admin/AdminFinancePage.jsx')) },
  { path: '/admin/ledger', group: 'admin', slug: 'admin-ledger', Component: lazy(() => import('../pages/admin/AdminLedgerPage.jsx')) },
  { path: '/admin/refunds', group: 'admin', slug: 'admin-refunds', Component: lazy(() => import('../pages/admin/AdminRefundsPage.jsx')) },
  { path: '/vendor/refunds', group: 'vendor', slug: 'vendor-refunds', Component: lazy(() => import('../pages/vendor/VendorRefundsPage.jsx')) },
  { path: '/retail-point/earnings', group: 'retail', slug: 'retail-earnings', Component: lazy(() => import('../pages/retail/RetailEarningsPage.jsx')) },
  { path: '/admin/reports/all', group: 'admin', slug: 'admin-business-reports', Component: lazy(() => import('../pages/admin/AdminReportsHubPage.jsx')) },
  { path: '/admin/retention', group: 'admin', slug: 'admin-data-retention', Component: lazy(() => import('../pages/admin/AdminRetentionPage.jsx')) },
  { path: '/vendor/reports/all', group: 'vendor', slug: 'vendor-business-reports', Component: lazy(() => import('../pages/vendor/VendorReportsHubPage.jsx')) },
  { path: '/dc/returns', group: 'dc', slug: 'dc-returns-refunds', Component: lazy(() => import('../pages/dc/DcReturnsPage.jsx')) },
  { path: '/delivery/earnings', group: 'delivery', slug: 'delivery-earnings', Component: lazy(() => import('../pages/delivery/DeliveryEarningsPage.jsx')) },
];
