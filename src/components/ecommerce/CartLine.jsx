import { memo } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Price from '../ui/Price';
import QuantityStepper from '../ui/QuantityStepper';
import { vendorById } from '../../data/mockVendors';
import { settings } from '../../data/mockSettings';
import { useCart } from '../../context/CartContext';

/** One cart line: image, vendor, name, variant, fulfilment hint, quantity and remove. */
function CartLine({ line, compact = false, onNavigate }) {
  const { updateQty, removeItem } = useCart();
  const { product } = line;
  const vendor = vendorById[product.vendorId];
  const rpOk = product.weightKg <= settings.retailPointMaxWeightKg;
  return (
    <li className="flex gap-md sm:gap-lg py-lg animate-fade-in">
      <Link to={`/product/${product.id}`} onClick={onNavigate} className="shrink-0">
        <img src={product.images[0]} alt={product.name} width="96" height="96" loading="lazy" className={`${compact ? 'w-20 h-20' : 'w-20 h-20 sm:w-24 sm:h-24'} rounded-md object-cover bg-muted`} />
      </Link>
      <div className="flex-1 min-w-0 flex flex-col gap-xs">
        <p className="font-label text-label text-logo-slate truncate">{vendor?.name}</p>
        <Link to={`/product/${product.id}`} onClick={onNavigate} className="font-title text-body-medium text-on-surface hover:text-primary line-clamp-2">{product.name}</Link>
        <p className="font-body text-body-sm text-logo-slate">
          {line.variant && <>{product.variants[0]?.name}: {line.variant} · </>}
          {rpOk ? 'Retail Point ready' : 'Home delivery only'}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-sm mt-xs">
          <QuantityStepper size="sm" value={line.qty} max={product.stock} onChange={(q) => updateQty(line.key, q)} label={`Quantity for ${product.name}`} />
          <div className="flex items-center gap-md">
            <Price value={product.price * line.qty} compareAt={product.compareAt ? product.compareAt * line.qty : undefined} />
          </div>
        </div>
        <button type="button" onClick={() => removeItem(line.key)} className="self-start inline-flex items-center gap-xs font-label text-label text-logo-slate hover:text-error transition-colors duration-state-change mt-xs">
          <Icon name="delete" className="text-body-sm" />
          Remove
        </button>
      </div>
    </li>
  );
}

CartLine.propTypes = {
  line: PropTypes.shape({ key: PropTypes.string.isRequired, qty: PropTypes.number.isRequired, variant: PropTypes.string, product: PropTypes.object.isRequired }).isRequired,
  compact: PropTypes.bool,
  onNavigate: PropTypes.func,
};

export default memo(CartLine);
