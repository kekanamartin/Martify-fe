import { NavLink } from 'react-router-dom';
import Icon from '../ui/Icon';
import { CountBadge } from '../ui/Badge';
import { useCart } from '../../context/CartContext';
import { cx } from '../../utils/format';

/**
 * Bottom tab bar for phones and tablets (BUILD_PLAN: mobile bottom navigation).
 * Hidden from `lg` up, where the full header is shown.
 */
export default function MobileBottomNav() {
  const { totals, setDrawerOpen, pulse } = useCart();
  const item = 'flex-1 flex flex-col items-center justify-center gap-[2px] min-h-[56px] font-label text-label transition-colors duration-state-change';
  const tabs = [
    { to: '/', icon: 'home', label: 'Home', end: true },
    { to: '/shop', icon: 'grid_view', label: 'Shop' },
    { to: '/deals/today', icon: 'local_offer', label: 'Deals' },
    { to: '/account', icon: 'person', label: 'Account' },
  ];
  return (
    <nav aria-label="Quick navigation" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-stretch max-w-xl mx-auto">
        {tabs.slice(0, 3).map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx(item, isActive ? 'text-primary' : 'text-logo-slate')}>
            {({ isActive }) => (
              <>
                <Icon name={t.icon} filled={isActive} className="text-title-md" />
                {t.label}
              </>
            )}
          </NavLink>
        ))}
        <button type="button" onClick={() => setDrawerOpen(true)} className={cx(item, 'text-logo-slate')} aria-label={`Cart, ${totals.itemCount} items`}>
          <span className="relative">
            <Icon name="shopping_bag" className="text-title-md" />
            <CountBadge count={totals.itemCount} pulseKey={pulse} className="-top-sm -right-md" />
          </span>
          Cart
        </button>
        <NavLink to={tabs[3].to} className={({ isActive }) => cx(item, isActive ? 'text-primary' : 'text-logo-slate')}>
          {({ isActive }) => (
            <>
              <Icon name={tabs[3].icon} filled={isActive} className="text-title-md" />
              {tabs[3].label}
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );
}
