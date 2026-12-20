import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import { statusTone } from '../../utils/status';

/** Status pill for a parcel status code with the API's label. */
export default function ParcelBadge({ status, label, size }) {
  return <Badge tone={statusTone(status)} size={size}>{label ?? status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</Badge>;
}
ParcelBadge.propTypes = { status: PropTypes.string.isRequired, label: PropTypes.string, size: PropTypes.string };
