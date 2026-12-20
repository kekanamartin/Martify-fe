import { memo } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import Price from '../ui/Price';
import QuantityStepper from '../ui/QuantityStepper';
import { useCart } from '../../context/CartContext';
import { formatRand } from '../../utils/format';

/** One cart line from the server: image, vendor, name, options, stock and price notices, quantity, remove. */
function CartLine({ line, compact = false, onNavigate }) {
  const { updateQty, changeOption, removeItem, priceChanges, dismissPriceChange } = useCart();
  const change = priceChanges[line.key];
  const soldOut = line.available <= 0;
  const max = Math.max(1, line.available);
  const optionText = line.variantOptions ? Object.values(line.variantOptions).join(' · ') : '';
  const promoActive = line.promotion && line.listUnitPrice > line.unitPrice;
  return (
    <li className="py-lg animate-fade-in" data-testid="cart-line">
      <div className="flex gap-md sm:gap-lg">
        <Link to={`/product/${line.productId}`} onClick={onNavigate} className="shrink-0">
          <img src={line.image} alt={line.name} width="96" height="96" loading="lazy" className={`${compact ? 'w-20 h-20' : 'w-20 h-20 sm:w-24 sm:h-24'} rounded-md object-cover bg-muted ${soldOut ? 'opacity-50' : ''}`} />
        </Link>
        <div className="flex-1 min-w-0 flex flex-col gap-xs">
          <p className="font-label text-label text-logo-slate truncate">{line.vendorName}</p>
          <Link to={`/product/${line.productId}`} onClick={onNavigate} className="font-title text-body-medium text-on-surface hover:text-primary line-clamp-2">{line.name}</Link>
          <p className="font-body text-body-sm text-logo-slate">
            {optionText && !line.needsOption && <>{optionText} · </>}
            {formatRand(line.unitPrice)} each
            {line.promotion && <> · <span className="text-tertiary">{line.promotion.title}</span></>}
          </p>
          {line.optionChoices?.length > 0 && (
            <label className="flex flex-wrap items-center gap-sm font-label text-label text-logo-slate">
              <span>{line.needsOption ? 'Choose an option' : 'Option'}</span>
              <select
                value={line.variantId ?? ''}
                onChange={(e) => e.target.value && changeOption(line.key, e.target.value)}
                aria-label={`Option for ${line.name}`}
                className={`min-h-[44px] rounded-md border bg-surface px-md font-body text-body-sm text-on-surface ${line.needsOption ? 'border-error' : 'border-border'}`}
              >
                {line.needsOption && <option value="">Select…</option>}
                {line.optionChoices.map((o) => <option key={o.id} value={o.id}>{o.label} · {formatRand(o.price)}</option>)}
              </select>
            </label>
          )}
          <div className="flex flex-wrap items-center justify-between gap-sm mt-xs">
            <QuantityStepper size="sm" value={line.quantity} max={max} onChange={(q) => updateQty(line.key, q)} label={`Quantity for ${line.name}`} />
            <Price value={line.needsOption || line.problem ? (line.estimate ?? line.unitPrice * line.quantity) : line.lineSubtotal} compareAt={promoActive ? line.listUnitPrice * line.quantity : undefined} />
          </div>
          <button type="button" onClick={() => removeItem(line.key)} className="self-start inline-flex items-center gap-xs font-label text-label text-logo-slate hover:text-error transition-colors duration-state-change mt-xs">
            <Icon name="delete" className="text-body-sm" />
            Remove
          </button>
        </div>
      </div>
      {line.problem && (
        <p role="alert" className="mt-sm flex items-start gap-xs rounded-md bg-error-container px-md py-sm font-label text-label text-on-error-container">
          <Icon name="error" className="text-body-sm" />
          <span>{line.problem}{!soldOut && line.available < line.quantity ? ' Lower the quantity to continue.' : ''}</span>
        </p>
      )}
      {!line.problem && line.available > 0 && line.available <= 5 && (
        <p className="mt-sm font-label text-label text-tertiary">Only {line.available} left in stock.</p>
      )}
      {change && (
        <p role="status" className="mt-sm flex items-center justify-between gap-md rounded-md bg-muted px-md py-sm font-label text-label text-on-surface">
          <span className="flex items-center gap-xs"><Icon name="sell" className="text-body-sm text-primary" />Price {change.to < change.from ? 'dropped' : 'changed'} from {formatRand(change.from)} to {formatRand(change.to)}.</span>
          <button type="button" onClick={() => dismissPriceChange(line.key)} className="text-primary underline decoration-dotted">OK</button>
        </p>
      )}
    </li>
  );
}

CartLine.propTypes = {
  line: PropTypes.shape({
    key: PropTypes.string.isRequired, productId: PropTypes.string.isRequired, name: PropTypes.string.isRequired, image: PropTypes.string,
    vendorName: PropTypes.string, quantity: PropTypes.number.isRequired, available: PropTypes.number, unitPrice: PropTypes.number, listUnitPrice: PropTypes.number,
    lineSubtotal: PropTypes.number, estimate: PropTypes.number, needsOption: PropTypes.bool, optionChoices: PropTypes.array, variantId: PropTypes.string, promotion: PropTypes.object, problem: PropTypes.string, variantOptions: PropTypes.object,
  }).isRequired,
  compact: PropTypes.bool,
  onNavigate: PropTypes.func,
};

export default memo(CartLine);
