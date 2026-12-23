import { lazy, Suspense, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import StoreHeader from './StoreHeader';
import TopStrip from './TopStrip';
import StoreFooter from './StoreFooter';
import MobileBottomNav from './MobileBottomNav';
import PageLoader from './PageLoader';
import ScrollToTop from './ScrollToTop';
import CookieBanner from './CookieBanner';
import { PortalContext } from './PortalContext';
import { portals } from '../../app/portals';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const CartDrawer = lazy(() => import('../ecommerce/CartDrawer'));

/**
 * Storefront shell: sticky header, page outlet, footer, mobile bottom nav and the
 * cart drawer. Customer account pages use the same shell with the account sidebar.
 */
export default function StoreLayout({ account = false }) {
  const { drawerOpen, setDrawerOpen } = useCart();
  const { user, ready } = useAuth();
  const { pathname } = useLocation();
  const [drawerLoaded, setDrawerLoaded] = useState(false);

  useEffect(() => {
    if (drawerOpen) setDrawerLoaded(true);
  }, [drawerOpen]);

  const content = (
    <div className="min-h-screen flex flex-col bg-page pb-safe-bottom-nav">
      <ScrollToTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-[80] bg-surface text-primary px-lg py-sm rounded-xl">Skip to content</a>
      <TopStrip />
      <StoreHeader />
      <div id="main" className="flex-1 flex flex-col">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </div>
      <StoreFooter />
      <MobileBottomNav />
      <CookieBanner />
      {drawerLoaded && (
        <Suspense fallback={null}>
          <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </Suspense>
      )}
    </div>
  );

  if (account && ready && !user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (account && !ready) return <PageLoader />;
  return account ? <PortalContext.Provider value={{ ...portals.account, key: 'account' }}>{content}</PortalContext.Provider> : content;
}

StoreLayout.propTypes = { account: PropTypes.bool };
