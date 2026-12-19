import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import PassCode from '../../components/portal/PassCode';
import StatusBadge from '../../components/portal/StatusBadge';
import OrderShipments from '../../components/ecommerce/OrderShipments';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getOrder } from '../../services/apiStubs';
import { retailPointById } from '../../data/mockRetailPoints';
import { settings } from '../../data/mockSettings';
import { formatDate } from '../../utils/format';

/** Account › Order tracking with the Retail Point collection pass (Stitch "Order Tracking"). */
export default function OrderTrackingPage() {
  const { orderId } = useParams();
  const { data: order, loading, error } = useAsync(() => getOrder(orderId), [orderId]);
  usePageTitle(`Tracking ${orderId}`);
  const rp = order?.retailPointId && retailPointById[order.retailPointId];
  const readyAt = order?.subOrders.flatMap((s) => s.history).find((h) => h.status === 'Ready for collection')?.at;
  const holdUntil = readyAt && new Date(new Date(readyAt).getTime() + settings.retailPointHoldDays * 86400000);

  if (error) {
    return <AccountPage title="Order not found"><EmptyState icon="receipt_long" title="We couldn't find that order" action={<Button to="/account/orders">Back to My Orders</Button>} /></AccountPage>;
  }

  return (
    <AccountPage
      crumbs={[{ label: 'My Orders', to: '/account/orders' }, { label: `#${orderId}`, to: `/account/orders/${orderId}` }, { label: 'Tracking' }]}
      title={`Tracking #${orderId}`}
      description={order ? `${order.subOrders.length} shipment${order.subOrders.length > 1 ? 's' : ''} · ${order.fulfilment === 'retail-point' ? 'Retail Point collection' : 'Home delivery'}` : 'Loading…'}
      actions={order && <StatusBadge status={order.status} />}
    >
      {loading || !order ? (
        <div className="space-y-md"><Skeleton className="h-48" /><Skeleton className="h-40" /></div>
      ) : (
        <>
          {rp && order.collectionOtp && (
            <section className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-xl items-center bg-surface border-2 border-primary rounded-md p-lg sm:p-xl animate-rise-in">
              <div className="space-y-md">
                <p className="font-label text-label text-primary">{order.status === 'Ready for collection' ? 'Ready for collection' : 'Your collection pass'}</p>
                <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{rp.name}</h2>
                <p className="font-body text-body-sm text-logo-slate">{rp.address}<br />{rp.hours}</p>
                {holdUntil && <p className="flex items-center gap-sm font-body text-body-sm text-on-surface"><Icon name="schedule" className="text-title-md text-primary" />Held until {formatDate(holdUntil, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}
                <p className="font-body text-body-sm text-logo-slate">Show this PIN at the counter to collect. We also sent it to you by SMS.</p>
                <Button variant="secondary" size="sm" icon="directions" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rp.address)}`}>Directions</Button>
              </div>
              <PassCode code={order.collectionOtp.replace(/(\d{3})(\d{3})/, '$1 $2')} label="Collection PIN" />
            </section>
          )}
          <OrderShipments order={order} />
        </>
      )}
    </AccountPage>
  );
}
