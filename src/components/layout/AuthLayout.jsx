import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import PageLoader from './PageLoader';
import ScrollToTop from './ScrollToTop';

/**
 * Minimal shell for sign-in, registration, OTP and vendor onboarding screens
 * (light header with "Back to store", thin footer), as in the Stitch auth designs.
 */
export default function AuthLayout() {
  const { pathname } = useLocation();
  const vendor = pathname.startsWith('/vendor');
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <ScrollToTop />
      <header className="w-full border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-lg sm:px-xl py-lg flex items-center justify-between gap-md">
          <div className="flex items-center gap-md min-w-0">
            <Logo />
            {vendor && <span className="hidden sm:inline-flex px-md py-xs rounded-full bg-muted font-label text-label text-primary">Vendor Onboarding</span>}
          </div>
          <div className="flex items-center gap-lg sm:gap-xl">
            {vendor ? (
              <>
                <Link to="/sell-on-martify" className="hidden sm:inline font-navigation text-navigation text-logo-slate hover:text-primary">Why sell on Martify?</Link>
                <Link to="/login" className="font-navigation text-navigation text-primary hover:underline">Vendor Sign In</Link>
              </>
            ) : (
              <>
                <Link to="/" className="inline-flex items-center gap-xs font-navigation text-navigation text-logo-slate hover:text-primary transition-colors duration-state-change">
                  <Icon name="arrow_back" className="text-title-md" />
                  <span>Back to store</span>
                </Link>
                <Link to="/staff/login" className="hidden sm:inline font-navigation text-navigation text-logo-slate hover:text-primary transition-colors duration-state-change">Staff portal</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="flex-1 flex flex-col">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </div>
      <footer className="w-full border-t border-border bg-surface py-lg px-lg sm:px-xl">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-md font-body text-body-sm text-logo-slate">
          <span>© 2026 Martify Online Store. All rights reserved.</span>
          <div className="flex items-center gap-lg">
            <Link to="/privacy" className="hover:text-primary">Privacy</Link>
            <Link to="/terms" className="hover:text-primary">Terms</Link>
            <Link to="/help" className="hover:text-primary">Help Centre</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
