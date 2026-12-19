import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import PortalSidebar from '../../components/layout/PortalSidebar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Price from '../../components/ui/Price';
import EmptyState from '../../components/ui/EmptyState';
import { useEnsureProducts } from '../../services/catalogueCache';
import { useSaved } from '../../context/SavedContext';
import { useCart } from '../../context/CartContext';
import { productById } from '../../data/mockProducts';
import { vendorById } from '../../data/mockVendors';
import { discountPercent, plural } from '../../utils/format';

/** Account › Wishlist & saved products. Saved in localStorage until the API exists. */
export default function WishlistPage() {
  usePageTitle('Wishlist');
  const { wishlist, toggleWishlist } = useSaved();
  const { addItem } = useCart();
  useEnsureProducts(wishlist);
  const items = wishlist.map((id) => productById[id]).filter(Boolean);
  const drops = items.filter((p) => p.compareAt).length;

  const moveAll = () => items.filter((p) => p.stock > 0).forEach((p, i, a) => addItem(p.id, { openDrawer: i === a.length - 1 }));

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <PortalSidebar className="lg:col-span-3 bg-surface border border-border rounded-lg p-lg space-y-xl" />
        <section className="lg:col-span-9 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-md pb-lg mb-xl border-b border-border">
            <div>
              <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xs">Wishlist &amp; Saved Products</h1>
              <p className="font-body text-body-sm text-logo-slate">{plural(items.length, 'saved item')}{drops > 0 && ` · ${plural(drops, 'item')} on sale`}</p>
            </div>
            {items.length > 0 && <Button icon="add_shopping_cart" onClick={moveAll}>Add all to cart</Button>}
          </div>

          {items.length === 0 ? (
            <EmptyState icon="favorite" title="Nothing saved yet" action={<Button to="/shop">Browse products</Button>}>Tap the heart on any product to save it here.</EmptyState>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-lg sm:gap-xl">
              {items.map((p, i) => {
                const off = discountPercent(p.price, p.compareAt);
                return (
                  <li key={p.id} className="stagger-item bg-surface border border-border rounded-lg p-lg flex flex-col justify-between" style={{ '--i': i }}>
                    <div>
                      <Link to={`/product/${p.id}`} className="block relative h-48 rounded-md overflow-hidden bg-muted mb-md">
                        <img src={p.images[0]} alt={p.name} loading="lazy" className="img-zoom w-full h-full object-cover" />
                        {off > 0 && <Badge tone="promo" size="sm" className="absolute top-sm left-sm">Price drop -{off}%</Badge>}
                      </Link>
                      <p className="font-label text-label text-logo-slate">{vendorById[p.vendorId]?.name}</p>
                      <h2 className="font-title text-title-md text-on-surface mb-xs"><Link to={`/product/${p.id}`} className="hover:text-primary">{p.name}</Link></h2>
                      <Price value={p.price} compareAt={p.compareAt} className="mb-md" />
                    </div>
                    <div className="flex items-center gap-sm">
                      <Button size="sm" className="flex-1" disabled={p.stock === 0} onClick={() => addItem(p.id)}>{p.stock === 0 ? 'Out of stock' : 'Add to cart'}</Button>
                      <button type="button" aria-label={`Remove ${p.name} from wishlist`} onClick={() => toggleWishlist(p.id)} className="press w-11 h-11 inline-flex items-center justify-center rounded-xl border border-border text-logo-slate hover:text-error hover:border-error">
                        <Icon name="delete" className="text-title-md" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
