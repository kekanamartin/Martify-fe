import { lazy, Suspense, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import { CountBadge } from '../ui/Badge';
import SearchBar from './SearchBar';
import { useCart } from '../../context/CartContext';
import { useSaved } from '../../context/SavedContext';
import { homeFor } from '../../app/access';
import { useAuth } from '../../context/AuthContext';
import { cx } from '../../utils/format';
import { PROMO_LINKS } from '../../app/navigation';

// Menus are only downloaded when first opened.
const MobileMenu = lazy(() => import('./MobileMenu'));

/**
 * Sticky storefront header from the Stitch home screen:
 * logo · categories · pill search · utility actions, then a promo navigation rail.
 * On phones the search drops to its own row and the menu opens as a drawer.
 */
export default function StoreHeader() {
  const { totals, setDrawerOpen, pulse } = useCart();
  const { wishlistCount } = useSaved();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  // Keep the menu mounted after its first open so the close animation can play.
  const [menuLoaded, setMenuLoaded] = useState(false);
  const openMenu = () => {
    setMenuLoaded(true);
    setMenuOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90 border-b border-border">
      <div className="max-w-7xl mx-auto px-lg sm:px-xl">
        <div className="flex items-center justify-between gap-md lg:gap-xl py-md lg:py-lg">
          <div className="flex items-center gap-xs lg:gap-xl shrink-0">
            <IconButton icon="menu" label="Open menu" className="lg:hidden -ml-sm" onClick={openMenu} />
            <Logo />
            <button
              type="button"
              onClick={openMenu}
              className="hidden lg:inline-flex items-center gap-xs rounded-full px-md py-sm font-navigation text-navigation text-on-surface transition-colors duration-state-change hover:bg-muted"
            >
              <Icon name="menu" className="text-title-md" />
              <span>Categories</span>
            </button>
          </div>

          <SearchBar className="hidden md:block flex-1 max-w-2xl" />

          <div className="flex items-center gap-xs sm:gap-sm shrink-0">
            <Link to="/retail-points" className="hidden xl:inline-flex items-center gap-xs rounded-full px-md py-sm font-navigation text-navigation text-on-surface transition-colors duration-state-change hover:bg-muted">
              <Icon name="storefront" className="text-title-md text-primary" />
              <span>Retail Points</span>
            </Link>
            <Link to="/track-order" className="hidden xl:inline-flex items-center gap-xs rounded-full px-md py-sm font-navigation text-navigation text-on-surface transition-colors duration-state-change hover:bg-muted">
              <Icon name="local_shipping" className="text-title-md text-primary" />
              <span>Track Order</span>
            </Link>
            <IconButton icon="favorite" label={`Saved items, ${wishlistCount}`} to="/account/wishlist" className="hidden sm:inline-flex">
              <CountBadge count={wishlistCount} className="!bg-tertiary" />
            </IconButton>
            {user ? (
              <Link to={homeFor(user)} className="hidden lg:inline-flex items-center gap-xs rounded-full px-md py-sm font-navigation text-navigation text-on-surface hover:bg-muted transition-colors duration-state-change">
                <Icon name="account_circle" className="text-title-md" />
                <span>{user.firstName} {user.lastName[0]}.</span>
              </Link>
            ) : (
              <Link to="/login" className="hidden lg:inline-flex items-center gap-xs rounded-full px-md py-sm font-navigation text-navigation text-on-surface hover:bg-muted transition-colors duration-state-change">
                <Icon name="person" className="text-title-md" />
                <span>Sign in</span>
              </Link>
            )}
            <IconButton icon="shopping_bag" label={`Shopping cart, ${totals.itemCount} items`} onClick={() => setDrawerOpen(true)}>
              <CountBadge count={totals.itemCount} pulseKey={pulse} />
            </IconButton>
          </div>
        </div>

        {/* Phone search row */}
        <SearchBar className="md:hidden pb-md" />

        {/* Promo navigation rail (scrolls sideways on small screens) */}
        <nav aria-label="Marketplace navigation" className="hidden sm:flex items-center justify-between gap-lg py-sm border-t border-border overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-xl shrink-0">
            {PROMO_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  cx(
                    'inline-flex items-center gap-xs font-navigation text-navigation whitespace-nowrap transition-colors duration-state-change',
                    l.promo ? 'text-tertiary hover:text-secondary' : isActive ? 'text-primary' : 'text-on-surface hover:text-primary',
                  )
                }
              >
                {l.promo && <span className="inline-block w-2 h-2 rounded-full bg-tertiary animate-pulse-dot" aria-hidden="true" />}
                <span>{l.label}</span>
              </NavLink>
            ))}
          </div>
          <Link to="/sell-on-martify" className="font-navigation text-navigation text-primary hover:underline decoration-dotted shrink-0 whitespace-nowrap">
            Sell on Martify
          </Link>
        </nav>
      </div>

      {menuLoaded && (
        <Suspense fallback={null}>
          <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
        </Suspense>
      )}
    </header>
  );
}
