import PropTypes from 'prop-types';
import { formatRand, plural, formatDeduction } from '../../utils/format';

/** Totals block used by the cart page and checkout. Every figure comes from the server. */
export default function OrderSummary({ totals, children }) {
  const row = 'flex items-center justify-between gap-md';
  const home = totals.deliveryMethod !== 'RETAIL_POINT';
  return (
    <div className="space-y-sm font-body text-body-sm text-on-surface">
      <div className={row}>
        <span>Subtotal ({plural(totals.itemCount ?? 0, 'item')})</span>
        <span className="tabular-nums">{formatRand(totals.subtotal)}</span>
      </div>
      {totals.promoSavings > 0 && (
        <div className={`${row} text-tertiary`}>
          <span>Deal savings (already included)</span>
          <span className="tabular-nums">{formatDeduction(totals.promoSavings)}</span>
        </div>
      )}
      {totals.discount > 0 && (
        <div className={`${row} text-success`}>
          <span>Coupon discount{totals.coupon?.code ? ` (${totals.coupon.code})` : ''}</span>
          <span className="tabular-nums">{formatDeduction(totals.discount)}</span>
        </div>
      )}
      <div className={row}>
        <span>{home ? 'Home delivery' : 'Retail Point collection'}</span>
        <span className="tabular-nums">{totals.deliveryFee === 0 ? 'Free' : formatRand(totals.deliveryFee)}</span>
      </div>
      <div className={`${row} pt-md mt-sm border-t border-border`}>
        <span className="font-title text-title-md">Total</span>
        <span className="font-title text-title-md tabular-nums">{formatRand(totals.total)}</span>
      </div>
      {totals.vatIncluded > 0 && <p className="font-label text-label text-logo-slate text-right">Includes VAT of {formatRand(totals.vatIncluded)} (VAT-registered vendors only)</p>}
      {children}
    </div>
  );
}

OrderSummary.propTypes = {
  totals: PropTypes.shape({
    itemCount: PropTypes.number, subtotal: PropTypes.number, promoSavings: PropTypes.number, discount: PropTypes.number, coupon: PropTypes.object,
    deliveryFee: PropTypes.number, total: PropTypes.number, vatIncluded: PropTypes.number, deliveryMethod: PropTypes.string,
  }).isRequired,
  children: PropTypes.node,
};
