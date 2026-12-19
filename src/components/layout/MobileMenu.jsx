import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Drawer from '../ui/Drawer';
import Icon from '../ui/Icon';
import { categories } from '../../data/mockCategories';
import { PROMO_LINKS } from '../../app/navigation';
import { useAuth } from '../../context/AuthContext';

/**
 * Category and navigation drawer. Used on phones for the whole menu and on desktop
 * for the "Categories" button.
 */
export default function MobileMenu({ open, onClose }) {
  const { user, logout } = useAuth();
  const linkCls = 'flex items-center gap-md px-xl py-md font-navigation text-navigation text-on-surface hover:bg-muted transition-colors duration-state-change';
  return (
    <Drawer open={open} onClose={onClose} title="Browse Martify" side="left" width="max-w-sm">
      <div className="py-md">
        <div className="px-xl pb-md mb-sm border-b border-border">
          {user ? (
            <Link to="/account" onClick={onClose} className="flex items-center gap-md">
              <span className="w-10 h-10 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center font-title">{user.firstName[0]}{user.lastName[0]}</span>
              <span>
                <span className="block font-title text-title-md text-on-surface">Hi, {user.firstName}</span>
                <span className="block font-label text-label text-logo-slate">View your account</span>
              </span>
            </Link>
          ) : (
            <div className="flex gap-sm">
              <Link to="/login" onClick={onClose} className="flex-1 text-center rounded-xl bg-primary text-on-primary px-lg py-sm font-body text-body-medium">Sign in</Link>
              <Link to="/register" onClick={onClose} className="flex-1 text-center rounded-xl border border-secondary text-secondary px-lg py-sm font-body text-body-medium">Register</Link>
            </div>
          )}
        </div>

        <p className="px-xl pt-sm pb-xs font-label text-label text-logo-slate">Shop</p>
        {PROMO_LINKS.map((l) => (
          <Link key={l.to} to={l.to} onClick={onClose} className={linkCls}>
            {l.promo ? <span className="w-2 h-2 rounded-full bg-tertiary mx-[7px]" aria-hidden="true" /> : <Icon name="chevron_right" className="text-body text-logo-slate" />}
            <span className={l.promo ? 'text-tertiary' : undefined}>{l.label}</span>
          </Link>
        ))}

        <p className="px-xl pt-lg pb-xs font-label text-label text-logo-slate">Categories</p>
        {categories.map((c) => (
          <Link key={c.id} to={`/category/${c.id}`} onClick={onClose} className={linkCls}>
            <Icon name={c.icon} className="text-title-md text-primary" />
            <span>{c.name}</span>
          </Link>
        ))}

        <p className="px-xl pt-lg pb-xs font-label text-label text-logo-slate">Help</p>
        {[
          { to: '/track-order', icon: 'local_shipping', label: 'Track Order' },
          { to: '/retail-points', icon: 'storefront', label: 'Retail Points' },
          { to: '/help', icon: 'help', label: 'Help Centre' },
          { to: '/sell-on-martify', icon: 'store', label: 'Sell on Martify' },
        ].map((l) => (
          <Link key={l.to} to={l.to} onClick={onClose} className={linkCls}>
            <Icon name={l.icon} className="text-title-md text-primary" />
            <span>{l.label}</span>
          </Link>
        ))}
        {user && (
          <button type="button" onClick={() => { logout(); onClose(); }} className={`${linkCls} w-full text-left`}>
            <Icon name="logout" className="text-title-md text-logo-slate" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </Drawer>
  );
}

MobileMenu.propTypes = { open: PropTypes.bool.isRequired, onClose: PropTypes.func.isRequired };
