import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import OrderTimeline from './OrderTimeline';
import { vendorById } from '../../data/mockVendors';
import { formatRand } from '../../utils/format';

/** One card per vendor sub-order: items, tracking number and timeline. */
export default function OrderShipments({ order }) {
  return (
    <div className="space-y-lg">
      {order.subOrders.map((s, i) => (
        <section key={s.id} className="bg-surface border border-border rounded-md p-lg sm:p-xl stagger-item" style={{ '--i': i }}>
          <header className="flex flex-wrap items-start justify-between gap-md pb-lg mb-lg border-b border-border">
            <div>
              <p className="font-label text-label text-logo-slate">Shipment {i + 1} of {order.subOrders.length} · {vendorById[s.vendorId]?.name}</p>
              <p className="font-title text-body-medium text-on-surface tabular-nums">Tracking {s.tracking}</p>
            </div>
            <Badge tone={s.status === 'Payment failed' ? 'danger' : ['Delivered', 'Collected'].includes(s.status) ? 'success' : 'info'}>{s.status}</Badge>
          </header>
          <ul className="space-y-xs mb-lg">
            {s.items.map((it) => (
              <li key={it.productId + (it.variant ?? '')} className="flex justify-between gap-md font-body text-body-sm">
                <span className="text-on-surface">{it.name}<span className="text-logo-slate"> · Qty {it.qty}{it.variant ? ` · ${it.variant}` : ''}</span></span>
                <span className="tabular-nums shrink-0">{formatRand(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          {s.status !== 'Payment failed' && <OrderTimeline subOrder={s} method={order.fulfilment} />}
        </section>
      ))}
    </div>
  );
}

OrderShipments.propTypes = { order: PropTypes.object.isRequired };
