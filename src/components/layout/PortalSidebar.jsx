import { useState } from 'react';
import PropTypes from 'prop-types';
import { NavLink, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import { usePortal } from './PortalContext';
import { useAuth } from '../../context/AuthContext';
import { cx } from '../../utils/format';
import { ADMIN_ITEM_ACCESS, can } from '../../app/access';

/**
 * Module 1 shows only the screens that are connected to the API. Screens for later
 * modules (orders, wallets, logistics...) stay visible to the Super Admin as a
 * labelled preview with sample data.
 */
function itemState(portalKey, item, user) {
  if (portalKey === 'admin') {
    const perms = ADMIN_ITEM_ACCESS[item.to];
    if (perms) return can(user, perms) ? 'live' : 'hidden';
    return user?.roles?.includes('SUPER_ADMIN') ? 'preview' : 'hidden';
  }
  if (item.preview) return 'hidden';
  if (item.perm && !can(user, item.perm)) return 'hidden';
  return 'live';
}

/**
 * Sidebar navigation for the account area and every back-office portal.
 * Desktop: the Stitch card sidebar (lg:col-span-3).
 * Phone/tablet: a compact "menu" button that expands the same list, so the
 * page content comes first and nothing scrolls sideways.
 *
 * The generated Stitch pages render this in place of their own <aside>, passing
 * the original class list so the grid layout stays exactly as designed.
 */
export default function PortalSidebar({ className }) {
  const portal = usePortal();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  if (!portal) return null;

  const sections = portal.sections
    .map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, state: itemState(portal.key, i, user) })).filter((i) => i.state !== 'hidden') }))
    .filter((s) => s.items.length);
  const current = sections.flatMap((s) => s.items).find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
  const isAccount = portal.key === 'account';

  return (
    <aside className={cx(className, 'min-w-0')}>
      {isAccount && user && (
        <div className="flex items-center gap-md pb-lg border-b border-border mb-lg">
          <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-title text-title-md shrink-0">
            {user.firstName[0]}
            {user.lastName[0]}
          </div>
          <div className="min-w-0">
            <p className="font-title text-title-md text-on-surface truncate">{user.firstName} {user.lastName}</p>
            <p className="font-label text-label text-logo-slate truncate">Member since {new Date(user.memberSince).getFullYear()}</p>
          </div>
        </div>
      )}

      {/* Phone/tablet toggle */}
      <button
        type="button"
        className="lg:hidden w-full flex items-center justify-between gap-md rounded px-md py-sm bg-muted text-primary font-navigation text-navigation"
        aria-expanded={open}
        aria-controls="portal-nav"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="inline-flex items-center gap-sm">
          <Icon name={current?.icon ?? 'menu'} className="text-title-md" />
          {current?.label ?? 'Menu'}
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="text-title-md" />
      </button>

      <nav id="portal-nav" aria-label={`${portal.label} navigation`} className={cx('space-y-lg lg:block', open ? 'block mt-lg animate-fade-in' : 'hidden')}>
        {sections.map((section) => (
          <div key={section.title}>
            <p className="font-label text-label text-logo-slate px-md mb-xs">{section.title}</p>
            <ul className="space-y-xs">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-sm rounded px-md py-sm font-navigation text-navigation transition-colors duration-state-change',
                        isActive ? 'bg-muted text-primary' : 'text-on-surface hover:bg-muted',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon name={item.icon} className={cx('text-title-md', !isActive && 'text-logo-slate')} />
                        <span className="truncate">{item.label}</span>
                        {item.state === 'preview' && <span className="ml-auto shrink-0 rounded-full bg-muted px-xs font-label text-[10px] text-logo-slate">Preview</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {isAccount && user && (
          <button type="button" onClick={() => logout()} className="w-full flex items-center gap-sm rounded px-md py-sm min-h-[44px] font-navigation text-navigation text-on-surface hover:bg-muted">
            <Icon name="logout" className="text-title-md text-logo-slate" />
            <span>Sign out</span>
          </button>
        )}
      </nav>
    </aside>
  );
}

PortalSidebar.propTypes = { className: PropTypes.string };
