import PropTypes from 'prop-types';
import { formatRand } from '../../utils/format';

/** Totals block used by the cart page and checkout ("Order Summary" in Stitch). */
export default function OrderSummary({ totals, children, methodLabel }) {
  const row = 'flex items-center justify-between gap-md';
  return (
    <div className="space-y-sm font-body text-body-sm text-on-surface">
      <div className={row}>
        <span>Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})</span>
        <span className="tabular-nums">{formatRand(totals.subtotal)}</span>
      </div>
      {totals.savings > 0 && (
        <div className={`${row} text-tertiary`}>
          <span>Deal savings (included)</span>
          <span className="tabular-nums">-{formatRand(totals.savings)}</span>
        </div>
      )}
      {totals.discount > 0 && (
        <div className={`${row} text-success`}>
          <span>Coupon discount</span>
          <span className="tabular-nums">-{formatRand(totals.discount)}</span>
        </div>
      )}
      <div className={row}>
        <span>{methodLabel ?? (totals.method === 'home' ? 'Home delivery' : 'Retail Point collection')}</span>
        <span className="tabular-nums">{totals.delivery === 0 ? 'Free' : formatRand(totals.delivery)}</span>
      </div>
      {totals.wallet > 0 && (
        <div className={`${row} text-success`}>
          <span>Martify Wallet credit</span>
          <span className="tabular-nums">-{formatRand(totals.wallet)}</span>
        </div>
      )}
      <div className={`${row} pt-md mt-sm border-t border-border`}>
        <span className="font-title text-title-md">Total</span>
        <span className="font-title text-title-md tabular-nums">{formatRand(totals.total)}</span>
      </div>
      {totals.vat > 0 && <p className="font-label text-label text-logo-slate text-right">Includes VAT of {formatRand(totals.vat)} (VAT-registered vendors)</p>}
      {children}
    </div>
  );
}

OrderSummary.propTypes = {
  totals: PropTypes.shape({
    itemCount: PropTypes.number, subtotal: PropTypes.number, savings: PropTypes.number, discount: PropTypes.number,
    delivery: PropTypes.number, wallet: PropTypes.number, total: PropTypes.number, vat: PropTypes.number, method: PropTypes.string,
  }).isRequired,
  children: PropTypes.node,
  methodLabel: PropTypes.string,
};
