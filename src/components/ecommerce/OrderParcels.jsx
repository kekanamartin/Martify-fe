import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Timeline from '../ops/Timeline';
import CollectionPanel from './CollectionPanel';
import { ROLE_LABELS, hiddenReason, statusTone } from '../../utils/status';
import { formatDateTime, formatRand } from '../../utils/format';

/** Time-stamped status history, newest first. */
export function StatusHistory({ history, label = 'Status history' }) {
  if (!history?.length) return null;
  return (
    <details className="group" open>
      <summary className="cursor-pointer font-navigation text-navigation text-primary list-none inline-flex items-center gap-xs">
        <Icon name="expand_more" className="text-body transition-transform duration-state-change group-open:rotate-180" />
        {label}
      </summary>
      <ol className="mt-md border-l-2 border-border pl-lg space-y-sm">
        {[...history].reverse().map((h, i) => (
          <li key={`${h.status}-${h.at}-${i}`} className="font-body text-body-sm">
            <span className="text-on-surface font-medium">{h.label}</span>
            <span className="text-logo-slate tabular-nums"> · {formatDateTime(h.at)}</span>
            {h.by && <span className="text-logo-slate"> · {ROLE_LABELS[h.by] ?? h.by}</span>}
            {!hiddenReason(h.reason) && <span className="block text-logo-slate">{h.reason}</span>}
          </li>
        ))}
      </ol>
    </details>
  );
}

StatusHistory.propTypes = { history: PropTypes.array, label: PropTypes.string };

/**
 * One card per parcel (sub-order) of an order from the API: items, tracking number, status
 * history, invoice and cancel buttons. Actions are optional so the same card works for the
 * confirmation page and the order detail page.
 */
export default function OrderParcels({ order, onCancel, onInvoice, cancelling, reviewTo, showCollection = false }) {
  return (
    <div className="space-y-lg">
      {order.parcels.map((p, i) => (
        <section key={p.id} className="bg-surface border border-border rounded-md p-lg sm:p-xl" data-testid="parcel">
          <header className="flex flex-wrap items-start justify-between gap-md pb-lg mb-lg border-b border-border">
            <div>
              <p className="font-label text-label text-logo-slate">Parcel {i + 1} of {order.parcels.length} · {p.vendor.name} · {p.subOrderNumber}</p>
              <p className="font-title text-body-medium text-on-surface tabular-nums">Tracking {p.trackingNumber}</p>
              {p.cancelReason && <p className="font-label text-label text-logo-slate">Reason: {p.cancelReason}</p>}
            </div>
            <Badge tone={statusTone(p.status)}>{p.statusLabel}</Badge>
          </header>
          <ul className="space-y-xs mb-lg">
            {p.items.map((it) => (
              <li key={it.id} className="flex justify-between gap-md font-body text-body-sm">
                <span className="text-on-surface">
                  <Link to={`/product/${it.productId}`} className="hover:text-primary">{it.name}</Link>
                  <span className="text-logo-slate"> · Qty {it.quantity}{it.cancelledQuantity > 0 && ` (${it.cancelledQuantity} cancelled)`}{it.variantOptions && ` · ${Object.values(it.variantOptions).join(' · ')}`}</span>
                  {it.canReview && reviewTo && <Link to={reviewTo} className="ml-sm text-primary underline decoration-dotted">Write a review</Link>}
                </span>
                <span className="tabular-nums shrink-0">{formatRand(it.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="font-body text-body-sm space-y-xs mb-lg">
            <div className="flex justify-between"><dt className="text-logo-slate">Parcel total (incl. delivery share {formatRand(p.deliveryFee)})</dt><dd className="tabular-nums font-medium">{formatRand(p.total)}</dd></div>
            {p.vatIncluded > 0 && <div className="flex justify-between"><dt className="text-logo-slate">VAT included</dt><dd className="tabular-nums">{formatRand(p.vatIncluded)}</dd></div>}
          </dl>
          {p.status === 'READY_FOR_COLLECTION' && showCollection && <div className="mb-lg"><CollectionPanel trackingNumber={p.trackingNumber} /></div>}
          {p.events?.length > 0 && (
            <div className="mb-lg">
              <h3 className="font-title text-body-medium text-on-surface mb-md">Tracking</h3>
              <Timeline events={p.events} />
            </div>
          )}
          <StatusHistory history={p.history} />
          {(p.invoice || p.canCancel || ['DELIVERED', 'COLLECTED_BY_CUSTOMER'].includes(p.status)) && (
            <div className="flex flex-wrap gap-sm mt-lg">
              {p.invoice && onInvoice && <Button variant="secondary" size="sm" icon="download" onClick={() => onInvoice(p.invoice)}>Invoice {p.invoice.invoiceNumber}</Button>}
              {['DELIVERED', 'COLLECTED_BY_CUSTOMER'].includes(p.status) && showCollection && <Button variant="secondary" size="sm" icon="assignment_return" to={`/account/returns/new?parcel=${encodeURIComponent(p.subOrderNumber)}`}>Return an item</Button>}
              {p.canCancel && onCancel && <Button variant="secondary" size="sm" icon="cancel" loading={cancelling === p.id} onClick={() => onCancel(p)}>Cancel this parcel</Button>}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

OrderParcels.propTypes = {
  order: PropTypes.object.isRequired,
  onCancel: PropTypes.func,
  onInvoice: PropTypes.func,
  cancelling: PropTypes.string,
  reviewTo: PropTypes.string,
  showCollection: PropTypes.bool,
};
