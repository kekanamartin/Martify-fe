import { lazy } from 'react';

/**
 * Hand-added routes that have no Stitch screen of their own (they reuse a page).
 * Kept apart from routeManifest.js, which scripts/stitch_to_jsx.py regenerates.
 */
export const extraRoutes = [
  { path: '/admin/settings', group: 'admin', slug: 'admin-commercial-settings', Component: lazy(() => import('../pages/admin/AdminSettingsPage.jsx')) },
  { path: '/vendor/products/:productId/edit', group: 'vendor', slug: 'vendor-edit-product', Component: lazy(() => import('../pages/vendor/VendorProductFormPage.jsx')) },
];
