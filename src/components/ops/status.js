import { cx } from '../../utils/format';

/** Readable words for the status codes of Module 3 records. */
export const LABELS = {
  SUBMITTED: 'Submitted', RECEIVING: 'Being received', RECEIVED: 'Received', RECEIVED_WITH_DIFFERENCES: 'Received with differences', CANCELLED: 'Cancelled',
  REQUESTED: 'Requested', APPROVED: 'Approved', REJECTED: 'Rejected', IN_TRANSIT: 'In transit',
  OPEN: 'Open', DISPATCHED: 'Dispatched', COMPLETED: 'Completed', COMPLETED_WITH_DISCREPANCIES: 'Completed with differences',
  EXPECTED: 'Expected', READY: 'Ready for collection', COLLECTED: 'Collected', RETURNED: 'Returned',
  CREATED: 'Created', ASSIGNED: 'Assigned', PICKED_UP: 'Picked up', ARRIVED: 'Arrived', DELIVERED: 'Delivered', FAILED: 'Failed',
  MISSING: 'Missing', EXTRA: 'Extra parcel', DAMAGED: 'Damaged',
  CHANGE_OF_MIND: 'Changed my mind', FAULTY: 'Faulty', WRONG_ITEM: 'Wrong item sent', DAMAGED_ON_ARRIVAL: 'Damaged on arrival', OTHER: 'Other',
  PICKUP: 'Courier collects it', RETAIL_POINT_DROP_OFF: 'Drop off at a Retail Point',
  CUSTOMER: 'Customer return', UNCOLLECTED: 'Not collected', FAILED_DELIVERY: 'Delivery failed',
  HOME_DELIVERY: 'Home delivery', RETAIL_POINT: 'Retail Point collection', VENDOR_PICKUP: 'Vendor pickup', WAREHOUSE_TO_DC: 'Warehouse to DC', DC_TO_RETAIL_POINT: 'DC to Retail Point', CUSTOMER_RETURN: 'Customer return', RETURN_TO_SENDER: 'Return to sender',
};
export const label = (code) => LABELS[code] ?? String(code ?? '').replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/** Badge tone for a Module 3 status code. */
export function tone(code) {
  if (['REJECTED', 'CANCELLED', 'FAILED', 'MISSING', 'DAMAGED', 'EXTRA', 'RETURNED', 'RETURN_TO_SENDER'].includes(code)) return 'danger';
  if (['RECEIVED', 'COMPLETED', 'COLLECTED', 'DELIVERED', 'APPROVED', 'ARRIVED', 'DISPATCHED'].includes(code)) return 'success';
  if (['RECEIVED_WITH_DIFFERENCES', 'COMPLETED_WITH_DISCREPANCIES'].includes(code)) return 'danger';
  if (['REQUESTED', 'SUBMITTED', 'EXPECTED', 'READY', 'OPEN', 'CREATED'].includes(code)) return 'outline';
  return 'info';
}
export const cls = cx;

/** Whole days left until a date (0 when it is today or past). */
export const daysLeft = (iso) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)) : null);
export const daysText = (iso) => { const d = daysLeft(iso); return d === null ? '–' : d === 0 ? 'Last day' : `${d} day${d === 1 ? '' : 's'} left`; };
