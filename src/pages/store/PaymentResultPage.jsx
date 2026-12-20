import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { redirectToPayFast, shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatRand } from '../../utils/format';

const POLL_MS = 2500;
const POLL_FOR_MS = 60000;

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
 * Where PayFast sends the browser back to. The browser return is never trusted: this page only
 * shows what the server says about the order (GET /account/orders/:n/payment-status), which
 * changes only after the server has verified PayFast's own notification (ITN).
 */
export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const orderNumber = params.get('order');
  const outcome = params.get('outcome');
  const { user, ready } = useAuth();
  const { refresh, removeCoupon } = useCart();
  const { toast } = useToast();
  const [status, setStatus] = useState(null);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [timedOut, setTimedOut] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const startedAt = useRef(Date.now());
  const timer = useRef(null);

  const state = status?.paymentState;
  const failed = state === 'FAILED';
  const paid = state === 'PAID' || state === 'PARTIALLY_REFUNDED' || state === 'REFUNDED';
  usePageTitle(failed ? 'Payment failed' : paid ? 'Payment successful' : 'Confirming payment');

  const poll = useCallback(async () => {
    try {
      const s = await shopApi.paymentStatus(orderNumber);
      setStatus(s);
      setError('');
      if (['PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(s.paymentState)) {
        setTimedOut(false);
        shopApi.order(orderNumber).then(setOrder).catch(() => {});
        if (s.paymentState !== 'FAILED') removeCoupon();
        refresh();
        return;
      }
    } catch (err) {
      if (err.status === 404) {
        setError('We could not find this order on your account.');
        return;
      }
      setError(err.message);
    }
    if (Date.now() - startedAt.current > POLL_FOR_MS) {
      setTimedOut(true);
      return;
    }
    timer.current = setTimeout(poll, POLL_MS);
  }, [orderNumber, refresh, removeCoupon]);

  useEffect(() => {
    if (!user || !orderNumber) return undefined;
    startedAt.current = Date.now();
    poll();
    return () => clearTimeout(timer.current);
  }, [user, orderNumber, poll]);

  const checkAgain = () => {
    clearTimeout(timer.current);
    startedAt.current = Date.now();
    setTimedOut(false);
    poll();
  };

  const payAgain = async () => {
    setRetrying(true);
    try {
      const res = await shopApi.payAgain(orderNumber);
      redirectToPayFast(res.redirect);
    } catch (err) {
      setRetrying(false);
      toast(err.message, { tone: 'error' });
    }
  };

  if (!orderNumber) return <Navigate to="/account/orders" replace />;
  if (ready && !user) return <Navigate to="/login" replace state={{ from: `/payment/result?order=${orderNumber}` }} />;

  const total = order?.total;
  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl lg:py-3xl bg-muted">
      <div className="w-full max-w-lg bg-surface border border-border rounded-lg p-xl sm:p-2xl text-center animate-scale-in" aria-live="polite">
        {error && !status ? (
          <>
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FDECEC] text-error mb-lg"><Icon name="error" className="text-section-display" /></span>
            <h1 className="font-display text-section-display text-on-surface mb-md">We could not check your payment</h1>
            <p className="font-body text-body text-logo-slate mb-xl">{error}</p>
            <div className="flex flex-col sm:flex-row gap-sm justify-center"><Button onClick={checkAgain} icon="refresh">Try again</Button><Button variant="secondary" to="/account/orders">My orders</Button></div>
          </>
        ) : failed ? (
          <>
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FDECEC] text-error mb-lg"><Icon name="error" className="text-section-display" /></span>
            <p className="font-label text-label text-error mb-xs">Payment not completed</p>
            <h1 className="font-display text-section-display text-on-surface mb-md">Payment failed</h1>
            <p className="font-body text-body text-logo-slate mb-xl">
              PayFast did not confirm your payment{total != null && <> of <strong className="text-on-surface tabular-nums">{formatRand(total)}</strong></>}. No money was taken and the reserved stock has been released.
            </p>
            <dl className="text-left divide-y divide-border rounded-md border border-border mb-xl font-body text-body-sm">
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Order reference</dt><dd className="font-medium">{orderNumber}</dd></div>
              {status?.payment?.reference && <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Payment reference</dt><dd className="font-medium">{status.payment.reference}</dd></div>}
            </dl>
            <div className="flex flex-col sm:flex-row gap-sm justify-center">
              <Button icon="refresh" onClick={payAgain} loading={retrying}>Try paying again</Button>
              <Button variant="secondary" to="/account/tickets/new">Contact support</Button>
            </div>
          </>
        ) : paid ? (
          <>
            <div className="flex justify-center mb-lg"><SuccessMark /></div>
            <p className="font-label text-label text-primary mb-xs">Payment confirmed by PayFast</p>
            <h1 className="font-display text-section-display text-on-surface mb-md">Payment successful</h1>
            <p className="font-body text-body text-logo-slate mb-xl">
              {total != null ? <>Your payment of <strong className="text-on-surface tabular-nums">{formatRand(total)}</strong> has been confirmed.</> : 'Your payment has been confirmed.'}
            </p>
            <dl className="text-left divide-y divide-border rounded-md border border-border mb-xl font-body text-body-sm">
              {status.payment?.reference && <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Payment reference</dt><dd className="font-medium">{status.payment.reference}</dd></div>}
              <div className="flex justify-between gap-md px-lg py-sm"><dt className="text-logo-slate">Order reference</dt><dd className="font-medium">{orderNumber}</dd></div>
            </dl>
            <Button to={`/order-confirmation/${orderNumber}`} block iconRight="arrow_forward">View order confirmation</Button>
            <Link to="/" className="inline-block mt-md font-body text-body-sm text-primary underline decoration-dotted">Continue shopping</Link>
          </>
        ) : timedOut ? (
          <>
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted text-primary mb-lg"><Icon name="hourglass_top" className="text-section-display" /></span>
            <h1 className="font-display text-section-display text-on-surface mb-md">Still waiting for PayFast</h1>
            <p className="font-body text-body text-logo-slate mb-xl">
              {outcome === 'cancelled' ? 'You left the payment page without paying. ' : ''}PayFast has not confirmed order {orderNumber} yet. Nothing is marked as paid until it does. Your items stay reserved until {status?.payBy ? new Date(status.payBy).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' }) : 'the hold ends'}.
            </p>
            <div className="flex flex-col sm:flex-row gap-sm justify-center">
              <Button icon="refresh" onClick={checkAgain}>Check again</Button>
              <Button variant="secondary" onClick={payAgain} loading={retrying}>Pay again</Button>
            </div>
          </>
        ) : (
          <div className="space-y-md" aria-busy="true">
            <Skeleton className="w-16 h-16 rounded-full mx-auto" />
            <Skeleton className="h-8 w-2/3 mx-auto" />
            <p className="font-body text-body-sm text-logo-slate">Confirming your payment with PayFast. This usually takes a few seconds…</p>
          </div>
        )}
      </div>
    </main>
  );
}
