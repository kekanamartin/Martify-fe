import { memo } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Badge from '../ui/Badge';
import Price from '../ui/Price';
import Rating from '../ui/Rating';
import { vendorById } from '../../data/mockVendors';
import { useCart } from '../../context/CartContext';
import { useSaved } from '../../context/SavedContext';
import { useQuickView } from '../../context/QuickViewContext';
import { cx, discountPercent } from '../../utils/format';

/**
 * Product card: the Stitch "card-action" (bordered, square image, vendor label,
 * title, rating, price and Add to cart). Adds wishlist, compare and quick view.
 * Memoised because product grids re-render on every filter change.
 */
function ProductCard({ product, index = 0, priority = false }) {
  const { addItem } = useCart();
  const { isSaved, toggleWishlist, isCompared, toggleCompare } = useSaved();
  const { openQuickView } = useQuickView();
  const vendor = vendorById[product.vendorId];
  const off = discountPercent(product.price, product.compareAt);
  const saved = isSaved(product.id);
  const compared = isCompared(product.id);
  const soldOut = product.stock === 0;
  const badge = off ? { tone: 'promo', text: `-${off}%` } : product.collections.includes('best-seller') ? { tone: 'best', text: 'Best Seller' } : product.collections.includes('new') ? { tone: 'new', text: 'New' } : null;

  return (
    <article className="group stagger-item relative flex flex-col justify-between bg-surface border border-border rounded-lg p-md sm:p-lg shadow-card transition-[box-shadow,transform,border-color] duration-state-change hover:border-primary/40 hover:shadow-lift hover:-translate-y-0.5" style={{ '--i': index % 12 }}>
      <div>
        <div className="relative w-full aspect-square rounded-md overflow-hidden bg-page mb-md">
          <Link to={`/product/${product.id}`} tabIndex={-1} aria-hidden="true">
            <img
              src={product.images[0]}
              alt=""
              width="400"
              height="400"
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="img-zoom w-full h-full object-cover"
            />
          </Link>
          {badge && <Badge tone={badge.tone} size="sm" className="absolute top-sm left-sm tabular-nums">{badge.text}</Badge>}
          <div className="absolute z-10 top-sm right-sm flex flex-col gap-xs">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="press inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface/95 text-on-surface hover:text-tertiary"
            >
              <Icon name="favorite" filled={saved} className={cx('text-title-md', saved && 'text-tertiary animate-pop')} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              aria-pressed={compared}
              aria-label={compared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              className={cx('press inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface/95 hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 transition-opacity duration-state-change', compared ? 'text-primary lg:opacity-100' : 'text-on-surface')}
            >
              <Icon name="compare_arrows" className="text-title-md" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => openQuickView(product.id)}
            className="hidden lg:flex absolute z-10 inset-x-sm bottom-sm items-center justify-center gap-xs rounded-xl bg-surface/95 text-primary py-xs font-navigation text-navigation translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 transition-[transform,opacity] duration-surface-enter ease-surface-enter"
          >
            <Icon name="visibility" className="text-body" />
            Quick view
          </button>
        </div>
        <p className="font-label text-label text-logo-slate mb-xs truncate">{vendor?.name}</p>
        <h3 className="font-title text-body-medium sm:text-title-md text-on-surface mb-xs line-clamp-2">
          <Link to={`/product/${product.id}`} className="hover:text-primary transition-colors duration-state-change after:absolute after:inset-0 after:content-[''] after:z-0">
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} />
      </div>
      <footer className="relative z-10 mt-md sm:mt-lg flex flex-wrap items-center justify-between gap-sm">
        <Price value={product.price} compareAt={product.compareAt} />
        <button
          type="button"
          disabled={soldOut}
          onClick={() => addItem(product.id)}
          className="press inline-flex items-center justify-center gap-xs rounded-xl bg-tertiary text-on-tertiary px-lg py-xs font-body text-body-sm hover:bg-secondary disabled:bg-muted disabled:text-logo-slate disabled:cursor-not-allowed"
        >
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </footer>
    </article>
  );
}

ProductCard.propTypes = {
  product: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    vendorId: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    compareAt: PropTypes.number,
    rating: PropTypes.number.isRequired,
    reviewCount: PropTypes.number,
    stock: PropTypes.number,
    images: PropTypes.arrayOf(PropTypes.string).isRequired,
    collections: PropTypes.arrayOf(PropTypes.string).isRequired,
  }).isRequired,
  index: PropTypes.number,
  priority: PropTypes.bool,
};

export default memo(ProductCard);
