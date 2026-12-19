import { createBrowserRouter } from 'react-router-dom';
import StoreLayout from '../components/layout/StoreLayout';
import AuthLayout from '../components/layout/AuthLayout';
import PortalLayout from '../components/layout/PortalLayout';
import RouteError from '../components/layout/RouteError';
import { routeManifest } from './routeManifest';
import { extraRoutes } from './extraRoutes';

/**
 * Every page is lazy-loaded (React.lazy in routeManifest.js), so each screen is
 * its own small chunk and the first load only downloads the shell and home page.
 */
const allRoutes = [...routeManifest, ...extraRoutes];

const toRoutes = (group) =>
  allRoutes
    .filter((r) => r.group === group)
    .sort((a, b) => (a.path === '*') - (b.path === '*'))
    .map(({ path, Component }) => (path === '/' ? { index: true, element: <Component /> } : { path, element: <Component /> }));

const PORTAL_GROUPS = ['vendor', 'admin', 'warehouse', 'dc', 'retail', 'delivery', 'shared'];

export const router = createBrowserRouter([
  { element: <AuthLayout />, errorElement: <RouteError />, children: [...toRoutes('auth'), ...toRoutes('vendor-public')] },
  { element: <StoreLayout account />, errorElement: <RouteError />, children: toRoutes('account') },
  ...PORTAL_GROUPS.map((g) => ({ element: <PortalLayout portalKey={g} />, errorElement: <RouteError />, children: toRoutes(g) })),
  { path: '/', element: <StoreLayout />, errorElement: <RouteError />, children: toRoutes('store') },
]);
