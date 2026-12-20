import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import AccountPage from '../../components/portal/PortalPage';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Price from '../../components/ui/Price';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { useSaved } from '../../context/SavedContext';
import { useCart } from '../../context/CartContext';
import { discountPercent, plural } from '../../utils/format';

/** Account › Wishlist: the customer's saved products from the API. */
export default function WishlistPage() {
  usePageTitle('Wishlist');
  const { wishlistItems, wishlistCount, wishlistLoading, wishlistError, reloadWishlist, toggleWishlist } = useSaved();
  const { addItem } = useCart();
  const items = wishlistItems.filter((i) => i.available && i.product);
  const gone = wishlistItems.filter((i) => !i.available || !i.product);

  const moveAll = () => items.filter((i) => i.product.stock > 0 && !i.product.variants?.length).forEach((i, idx, a) => addItem(i.productId, { openDrawer: idx === a.length - 1 }));

  return (
    <AccountPage title="Wishlist & Saved Products" description={plural(wishlistCount, 'saved item')} actions={items.length > 0 && <Button icon="add_shopping_cart" onClick={moveAll}>Add all to cart</Button>}>
      {wishlistError ? (
        <EmptyState icon="cloud_off" title="We could not load your wishlist" action={<Button onClick={reloadWishlist}>Try again</Button>}>{wishlistError}</EmptyState>
      ) : wishlistLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-lg" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />)}</div>
      ) : wishlistItems.length === 0 ? (
        <EmptyState icon="favorite" title="Nothing saved yet" action={<Button to="/shop">Browse products</Button>}>Tap the heart on any product to save it here.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-lg sm:gap-xl">
          {items.map(({ product: p }, i) => {
            const off = discountPercent(p.price, p.compareAt);
            return (
              <li key={p.id} className="stagger-item bg-surface border border-border rounded-lg p-lg flex flex-col justify-between" style={{ '--i': i }}>
                <div>
                  <Link to={`/product/${p.id}`} className="block relative h-48 rounded-md overflow-hidden bg-muted mb-md">
                    <img src={p.images?.[0] ?? p.image} alt={p.name} loading="lazy" className="img-zoom w-full h-full object-cover" />
                    {off > 0 && <Badge tone="promo" size="sm" className="absolute top-sm left-sm">-{off}%</Badge>}
                  </Link>
                  <p className="font-label text-label text-logo-slate">{p.vendorName}</p>
                  <h2 className="font-title text-title-md text-on-surface mb-xs"><Link to={`/product/${p.id}`} className="hover:text-primary">{p.name}</Link></h2>
                  <Price value={p.price} compareAt={p.compareAt} className="mb-md" />
                </div>
                <div className="flex items-center gap-sm">
                  <Button size="sm" className="flex-1" disabled={p.stock === 0} onClick={() => addItem(p.id, { name: p.name })}>{p.stock === 0 ? 'Out of stock' : 'Add to cart'}</Button>
                  <button type="button" aria-label={`Remove ${p.name} from wishlist`} onClick={() => toggleWishlist(p.id)} className="press w-11 h-11 inline-flex items-center justify-center rounded-xl border border-border text-logo-slate hover:text-error hover:border-error">
                    <Icon name="delete" className="text-title-md" />
                  </button>
                </div>
              </li>
            );
          })}
          {gone.map((i) => (
            <li key={i.productId} className="bg-muted border border-border rounded-lg p-lg flex flex-col justify-between gap-md">
              <p className="font-body text-body-sm text-logo-slate">A product you saved is no longer for sale.</p>
              <Button size="sm" variant="secondary" onClick={() => toggleWishlist(i.productId)}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
    </AccountPage>
  );
}
