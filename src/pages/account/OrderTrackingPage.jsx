import { Navigate, useParams } from 'react-router-dom';

/** Tracking now lives on the order detail page (parcels with tracking numbers and status history). */
export default function OrderTrackingPage() {
  const { orderId } = useParams();
  return <Navigate to={`/account/orders/${orderId}`} replace />;
}
