import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import { label, tone } from './status';

/** Badge for any Module 3 status code (inbound, transfer, manifest, shipment, return, discrepancy). */
export default function Pill({ code, size }) {
  return <Badge tone={tone(code)} size={size}>{label(code)}</Badge>;
}
Pill.propTypes = { code: PropTypes.string.isRequired, size: PropTypes.string };
