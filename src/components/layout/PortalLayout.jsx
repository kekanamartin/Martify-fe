import { Suspense, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import { PortalContext } from './PortalContext';
import PageLoader from './PageLoader';
import ScrollToTop from './ScrollToTop';
import { portals } from '../../app/portals';
import { ADMIN_ITEM_ACCESS, PORTAL_ACCESS, STAFF_PAGE_ACCESS, can, homeFor, pageAccessFor } from '../../app/access';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

/** The name shown in the portal's top bar for the signed-in person. */
function badgeName(portalKey, user) {
  if (!user) return '';
  const a = user.assignments ?? {};
  if (portalKey === 'vendor') return user.vendor?.name ?? 'Vendor Central';
  if (portalKey === 'warehouse') return a.warehouses?.[0] ? `${a.warehouses[0].name} · ${a.warehouses[0].code}` : 'No warehouse assigned';
  if (portalKey === 'dc') return a.distributionCentres?.[0] ? `${a.distributionCentres[0].name} · ${a.distributionCentres[0].code}` : 'No DC assigned';
  if (portalKey === 'retail') return a.retailPoints?.[0]?.name ?? 'No Retail Point assigned';
  return `${user.firstName} ${user.lastName[0] ?? ''}. (${user.roleNames?.[0] ?? 'Staff'})`;
}

/** Shown when a signed-in person opens a portal their role does not allow. */
function NoAccess({ user }) {
  return (
    <main className="flex-1 flex items-center justify-center px-lg py-3xl">
      <div className="max-w-md text-center space-y-md">
        <Icon name="lock" className="text-hero-display-mobile text-primary" />
        <h1 className="font-display text-section-display text-on-surface">You do not have access to this area</h1>
        <p className="font-body text-body text-logo-slate">You are signed in as {user.email}. Ask a Martify administrator if you need access.</p>
        <Button to={homeFor(user)}>Go to my dashboard</Button>
      </div>
    </main>
  );
}
NoAccess.propTypes = { user: PropTypes.object.isRequired };

/**
 * Shell for back-office portals (vendor, admin, warehouse, DC, Retail Point,
 * delivery partner, shared staff pages): the midnight-navy top bar and footer
 * from the Stitch screens. Each page renders its own <main> and <PortalSidebar />.
 */
export default function PortalLayout({ portalKey }) {
  const { user, ready, logout } = useAuth();
  const { pathname } = useLocation();
  const portal = useMemo(() => ({ ...portals[portalKey], key: portalKey, user: portals[portalKey].user && { ...portals[portalKey].user, name: badgeName(portalKey, user) } }), [portalKey, user]);

  if (!ready) return <PageLoader />;
  if (!user) return <Navigate to={portalKey === 'vendor' ? '/login' : '/staff/login'} replace state={{ from: pathname }} />;
  const portalAllowed = can(user, PORTAL_ACCESS[portalKey]);
  // Inside the admin portal each page also needs its own permission (a Finance Admin opening /admin/products gets the neutral page).
  const allowed = portalAllowed && can(user, pageAccessFor(portalKey === 'admin' ? ADMIN_ITEM_ACCESS : STAFF_PAGE_ACCESS, pathname));
  // A vendor waiting for approval can only see the application status and the business profile.
  if (allowed && portalKey === 'vendor' && user.vendor?.status !== 'APPROVED' && pathname !== '/vendor/profile') {
    return <Navigate to="/vendor/pending" replace />;
  }

  // Someone without access (for example a customer opening /admin) gets a neutral bar:
  // no portal name, role badge or portal links.
  const chrome = portalAllowed ? portal : { home: '/', label: null, headerLinks: null, user: null, footer: null, footerLink: null };

  return (
    <PortalContext.Provider value={portal}>
      <ScrollToTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-[80] bg-surface text-primary px-lg py-sm rounded-xl">Skip to content</a>
      <div className="min-h-screen flex flex-col bg-surface">
        <header className="sticky top-0 z-40 bg-secondary text-on-secondary border-b border-logo-slate">
          <div className="max-w-7xl mx-auto px-lg sm:px-xl py-md flex items-center justify-between gap-lg">
            <div className="flex items-center gap-md min-w-0">
              <Logo to={chrome.home} onDark />
              {chrome.label && <span className="px-md py-xs rounded-full bg-muted text-on-muted font-label text-label truncate">{chrome.label}</span>}
            </div>
            <div className="flex items-center gap-lg shrink-0">
              {chrome.headerLinks?.map((l) => (
                <Link key={l.to} to={l.to} className="hidden sm:inline-flex items-center gap-xs font-navigation text-navigation text-border hover:text-on-secondary transition-colors duration-state-change">
                  {l.icon && <Icon name={l.icon} className="text-title-md" />}
                  <span>{l.label}</span>
                </Link>
              ))}
              {chrome.user && (
                <Link to="/staff/profile" className="inline-flex items-center gap-xs rounded-full bg-surface text-on-surface px-md py-xs font-navigation text-navigation max-w-[52vw]">
                  <Icon name={chrome.user.icon} className="text-title-md text-primary" />
                  <span className="truncate">{chrome.user.name}</span>
                </Link>
              )}
              <button type="button" onClick={() => logout()} className="inline-flex items-center gap-xs min-h-[44px] font-navigation text-navigation text-border hover:text-on-secondary">
                <Icon name="logout" className="text-title-md" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
              {portalAllowed && !chrome.user && !chrome.headerLinks && (
                <Link to={chrome.home} className="font-navigation text-navigation text-border hover:text-on-secondary">Dashboard Overview</Link>
              )}
            </div>
          </div>
        </header>

        <div id="main" className="flex-1 flex flex-col">
          {allowed ? (
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          ) : (
            <NoAccess user={user} />
          )}
        </div>

        <footer className="w-full bg-secondary text-on-secondary py-xl mt-3xl">
          <div className="max-w-7xl mx-auto px-lg sm:px-xl flex flex-col sm:flex-row items-center justify-between gap-sm font-label text-label text-border">
            <p>{chrome.footer ?? '© 2026 Martify Platform'}</p>
            <div className="flex items-center gap-lg">
              {chrome.footerLink && <Link to={chrome.footerLink.to} className="hover:text-on-secondary">{chrome.footerLink.label}</Link>}
              {portalAllowed && <Link to="/staff/notifications" className="hover:text-on-secondary">Notifications</Link>}
              <Link to="/" className="hover:text-on-secondary">Public store</Link>
            </div>
          </div>
        </footer>
      </div>
    </PortalContext.Provider>
  );
}

PortalLayout.propTypes = { portalKey: PropTypes.oneOf(Object.keys(portals)).isRequired };
