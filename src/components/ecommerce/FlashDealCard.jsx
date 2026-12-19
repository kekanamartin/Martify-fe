import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import Price from '../ui/Price';
import { useCart } from '../../context/CartContext';
import { discountPercent } from '../../utils/format';

/** One Day Only card. The "claimed / left" bar shows only when the vendor set a stock limit. */
export default function FlashDealCard({ product, index = 0 }) {
  const { addItem } = useCart();
  const limit = product.stockLimit;
  const hasLimit = Number.isFinite(limit) && limit > 0;
  const claimed = hasLimit ? Math.min(100, Math.round(((product.sold ?? 0) / limit) * 100)) : 0;
  const left = hasLimit ? product.remaining ?? Math.max(0, limit - (product.sold ?? 0)) : product.stock;
  const off = discountPercent(product.price, product.compareAt);
  const soldOut = (hasLimit && left <= 0) || product.stock === 0;
  return (
    <article className="stagger-item group relative flex flex-col justify-between bg-surface border border-border rounded-md p-md sm:p-lg hover:border-primary transition-colors duration-state-change" style={{ '--i': index }}>
      <div>
        <div className="relative w-full aspect-square rounded-md overflow-hidden bg-muted mb-md">
          <img src={product.images?.[0] ?? product.image} alt={product.name} loading="lazy" className="img-zoom w-full h-full object-cover" />
          {off > 0 && <Badge tone="promo" size="sm" className="absolute top-sm left-sm">-{off}% FLASH</Badge>}
        </div>
        <p className="font-label text-label text-logo-slate mb-xs">{product.vendorName}</p>
        <h3 className="font-title text-body-medium sm:text-title-md text-on-surface mb-sm line-clamp-2">
          <Link to={`/product/${product.id}`} className="hover:text-primary">{product.name}</Link>
        </h3>
        <div className="mb-sm">
          <div className="flex justify-between font-label text-label text-tertiary mb-xs tabular-nums">
            {hasLimit ? <span>{claimed}% claimed</span> : <span>Limited time price</span>}
            <span>{left} left</span>
          </div>
          {hasLimit && (
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-tertiary rounded-full origin-left transition-transform duration-surface-enter" style={{ transform: `scaleX(${claimed / 100})` }} />
            </div>
          )}
        </div>
      </div>
      <footer className="mt-md flex flex-wrap items-center justify-between gap-sm">
        <Price value={product.price} compareAt={product.compareAt} />
        <button type="button" disabled={soldOut} onClick={() => addItem(product.id, { name: product.name })} className="press rounded-xl bg-tertiary text-on-tertiary px-lg py-xs font-body text-body-sm hover:bg-secondary disabled:bg-muted disabled:text-logo-slate disabled:cursor-not-allowed">{soldOut ? 'Sold out' : 'Claim deal'}</button>
      </footer>
    </article>
  );
}

FlashDealCard.propTypes = { product: PropTypes.object.isRequired, index: PropTypes.number };
