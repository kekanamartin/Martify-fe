import PropTypes from 'prop-types';
import Badge from '../ui/Badge';

const GOOD = /^(Delivered|Collected|Refunded|Credited|Settled|Resolved|Published|Approved|Active|Paid|Verified|Live|Received|Connected|Sent|Restocked|Reconciled|Online|Operational|On shift|Handed|Sorted|Inspected|Packed|Sealed|Loaded|Closed|Dispatched to DC|Picked)/;
const BAD = /(fail|cancel|reject|missing|revoked|suspend|removed|declin|blocked|frozen|overdue|disconnect|damaged|mismatch|flagged|urgent|short|expired|issues|disabled|write-off)/i;
const WAITING = /(awaiting|pending|ready for collection|authorised|requested|in review|needs|expires soon|high)/i;

/** Maps any order/return/refund/ticket status to a badge tone. */
export default function StatusBadge({ status, size = 'md' }) {
  const tone = BAD.test(status) ? 'danger' : GOOD.test(status) ? 'success' : WAITING.test(status) ? 'promo' : 'info';
  return <Badge tone={tone === 'promo' ? 'outline' : tone} size={size}>{status}</Badge>;
}

StatusBadge.propTypes = { status: PropTypes.string.isRequired, size: PropTypes.oneOf(['sm', 'md']) };
