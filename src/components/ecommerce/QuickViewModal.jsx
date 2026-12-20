import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Price from '../ui/Price';
import Rating from '../ui/Rating';
import Skeleton from '../ui/Skeleton';
import QuantityStepper from '../ui/QuantityStepper';
import VariantPicker from './VariantPicker';
import useAsync from '../../hooks/useAsync';
import { getProduct } from '../../services/apiStubs';
import { useCart } from '../../context/CartContext';
import { variantIdFor } from '../../utils/variants';
import { discountPercent } from '../../utils/format';

/** Product quick view, opened from product cards. Loaded lazily on first use. */
export default function QuickViewModal({ productId, onClose }) {
  const { data: product, loading } = useAsync(() => getProduct(productId), [productId]);
  const { addItem } = useCart();
  const [variant, setVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const chosen = variant ?? product?.variants[0]?.options[0];
  const off = product ? discountPercent(product.price, product.compareAt) : 0;

  return (
    <Modal open onClose={onClose} title={product?.name ?? 'Quick view'} size="lg" padded={false} hideTitle>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-xl p-xl pt-3xl md:pt-xl">
        {loading || !product ? (
          <>
            <Skeleton className="aspect-square w-full" />
            <div className="space-y-md">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-9 w-4/5" />
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-24 w-full" />
            </div>
          </>
        ) : (
          <>
            <div className="relative aspect-square rounded-md overflow-hidden bg-muted">
              <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover animate-fade-in" />
              {off > 0 && <Badge tone="promo" className="absolute top-md left-md">Save {off}%</Badge>}
            </div>
            <div className="flex flex-col gap-lg">
              <div>
                <Link to={`/vendors/${product.vendor.id}`} onClick={onClose} className="font-label text-label text-primary hover:underline">{product.vendor.name}</Link>
                <h2 className="font-display text-hero-display-mobile text-on-surface mt-xs">{product.name}</h2>
                <Rating value={product.rating} count={product.reviewCount} showStars className="mt-sm" />
              </div>
              <Price value={product.price} compareAt={product.compareAt} size="lg" />
              <p className="font-body text-body-sm text-logo-slate line-clamp-4">{product.description}</p>
              {product.variants[0] && <VariantPicker variant={product.variants[0]} value={chosen} onChange={setVariant} />}
              <div className="flex flex-wrap items-center gap-md">
                <QuantityStepper value={qty} max={Math.max(1, product.stock)} onChange={setQty} />
                <Button
                  icon="shopping_bag"
                  className="flex-1"
                  disabled={!product.stock}
                  onClick={() => {
                    addItem(product.id, { variantId: variantIdFor(product, chosen), qty, name: product.name });
                    onClose();
                  }}
                >
                  Add to cart
                </Button>
              </div>
              <Link to={`/product/${product.id}`} onClick={onClose} className="font-body text-body-medium text-primary underline decoration-dotted underline-offset-4 hover:text-secondary">
                View full details
              </Link>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

QuickViewModal.propTypes = { productId: PropTypes.string.isRequired, onClose: PropTypes.func.isRequired };
