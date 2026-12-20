import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import { PAYMENT_LABELS, paymentTone, statusTone } from '../../utils/status';

/** True when the payment badge would only repeat the order status (for example "Payment failed" twice). */
export const paymentRepeatsStatus = (statusLabel, paymentState) => String(statusLabel ?? '').trim().toLowerCase() === String(PAYMENT_LABELS[paymentState] ?? '').trim().toLowerCase();

/** The order status badge, plus the payment badge only when it says something the status does not. */
export default function OrderBadges({ status, statusLabel, paymentState, size }) {
  return (
    <div className="flex flex-wrap gap-xs">
      <Badge tone={statusTone(status)} size={size}>{statusLabel}</Badge>
      {paymentState && !paymentRepeatsStatus(statusLabel, paymentState) && <Badge tone={paymentTone(paymentState)} size={size}>{PAYMENT_LABELS[paymentState]}</Badge>}
    </div>
  );
}

OrderBadges.propTypes = { status: PropTypes.string.isRequired, statusLabel: PropTypes.string.isRequired, paymentState: PropTypes.string, size: PropTypes.string };
