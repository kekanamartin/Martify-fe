import { Link, useLocation, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getOrder } from '../../services/apiStubs';
import { formatRand } from '../../utils/format';

/** Animated success tick (SVG stroke draw). */
function SuccessMark() {
  return (
    <svg viewBox="0 0 52 52" className="check-draw w-16 h-16" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#E8ECF7" />
      <path d="M15 27l7 7 15-16" fill="none" stroke="#001E8C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * PayFast return page (Stitch "Payment Result"). In production the browser return
 * is never trusted on its own: this page polls the order until the server has
 * verified the PayFast ITN, then shows success or failure.
 * TODO: Replace with real API: poll GET /orders/:id/payment-status.
 */
export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const orderId = params.get('order');
  const { data, loading } = useAsync(() => (state?.order ? Promise.resolve(state.order) : getOrder(orderId)), [orderId]);
  const failed = (data?.status ?? params.get('status')) === 'Payment failed' || params.get('status') === 'failed';
  usePageTitle(failed ? 'Payment failed' : 'Payment successful');

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl lg:py-3xl bg-muted">
      <div className="w-full max-w-lg bg-surface border border-border rounded-lg p-xl sm:p-2xl text-center animate-scale-in">
        {loading ? (
          <div className="space-y-md" aria-busy="true">
            <Skeleton className="w-16 h-16 rounded-full mx-auto" />
            <Skeleton className="h-8 w-2/3 mx-auto" />
            <Skeleton className="h-4 w-full" />
            <p className="font-body text-body-sm text-logo-slate">Confirming your payment with PayFast…</p>
          </div>
        ) : failed ? (
          <>
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FDECEC] text-error mb-lg"><Icon name="error" className="text-section-display" /></span>
            <p className="font-label text-label text-error mb-xs">Payment not completed</p>
            <h1 className="font-display text-section-display text-on-surface mb-md">Payment failed</h1>
            <p className="font-body text-body text-logo-slate mb-xl">
              PayFast did not confirm your payment of <strong className="text-on-surface tabular-nums">{formatRand(data?.totals.total ?? 0)}</strong>. No money was taken. Your items are still in your cart and the reserved stock has been released.
            </p>
            <dl className="text-left divide-y divide-border rounded-md border border-border mb-xl font-body text-body-sm">
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Order reference</dt><dd className="font-medium">#{orderId}</dd></div>
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Reason</dt><dd className="font-medium text-right">Declined or cancelled at PayFast</dd></div>
            </dl>
            <div className="flex flex-col sm:flex-row gap-sm justify-center">
              <Button to="/checkout" icon="refresh">Try again</Button>
              <Button variant="secondary" to="/contact">Contact support</Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-center mb-lg"><SuccessMark /></div>
            <p className="font-label text-label text-primary mb-xs">Payment verified by PayFast</p>
            <h1 className="font-display text-section-display text-on-surface mb-md">Payment successful</h1>
            <p className="font-body text-body text-logo-slate mb-xl">
              Your payment of <strong className="text-on-surface tabular-nums">{formatRand(data.totals.total)}</strong> via {data.payment.method} has been confirmed.
            </p>
            <dl className="text-left divide-y divide-border rounded-md border border-border mb-xl font-body text-body-sm">
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Transaction ID</dt><dd className="font-medium">{data.payment.reference}</dd></div>
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Order reference</dt><dd className="font-medium">#{data.id}</dd></div>
            </dl>
            <Button to={`/order-confirmation/${data.id}`} block iconRight="arrow_forward">View order confirmation</Button>
            <Link to="/" className="inline-block mt-md font-body text-body-sm text-primary underline decoration-dotted">Continue shopping</Link>
          </>
        )}
      </div>
    </main>
  );
}
