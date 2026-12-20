/** Badge tone for an order status code from the status engine. */
export function statusTone(status) {
  if (['PAYMENT_FAILED', 'CANCELLED', 'DELIVERY_FAILED', 'RETURNED_TO_SENDER'].includes(status)) return 'danger';
  if (['DELIVERED', 'COLLECTED_BY_CUSTOMER'].includes(status)) return 'success';
  if (['PENDING_PAYMENT', 'READY_FOR_COLLECTION'].includes(status)) return 'outline';
  return 'info';
}

/** Badge tone for a payment state. */
export function paymentTone(state) {
  if (state === 'PAID') return 'success';
  if (state === 'FAILED') return 'danger';
  return 'outline';
}

export const PAYMENT_LABELS = { UNPAID: 'Unpaid', PAID: 'Paid', FAILED: 'Payment failed', PARTIALLY_REFUNDED: 'Partly refunded', REFUNDED: 'Refunded' };

export const ROLE_LABELS = {
  CUSTOMER: 'Customer', VENDOR: 'Vendor', ADMIN: 'Martify staff', PAYFAST: 'PayFast', SYSTEM: 'System',
  WAREHOUSE: 'Warehouse', DC: 'Distribution centre', RETAIL_POINT: 'Retail Point', SHIPDAY: 'Courier', DRIVER: 'Courier',
};

/** Reasons written by the system for its own bookkeeping; customers do not need to see them. */
export const hiddenReason = (reason) => !reason || /^Derived from /i.test(reason);

/** Staff see the ticket from the other side: "Waiting for customer" where the customer sees "Waiting for you". */
export const ADMIN_TICKET_STATUS = {
  OPEN: { label: 'Open', tone: 'info' },
  AWAITING_CUSTOMER: { label: 'Waiting for customer', tone: 'outline' },
  CLOSED: { label: 'Closed', tone: 'success' },
};

export const TICKET_STATUS = {
  OPEN: { label: 'Open', tone: 'info' },
  AWAITING_CUSTOMER: { label: 'Waiting for you', tone: 'outline' },
  CLOSED: { label: 'Closed', tone: 'success' },
};
