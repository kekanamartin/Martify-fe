import { useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import PassCode from '../../components/portal/PassCode';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { cancelReturn, getReturn } from '../../services/accountApi';
import { RETURN_REASONS, RETURN_STEPS } from '../../data/mockAccount';
import { productById } from '../../data/mockProducts';
import { retailPointById } from '../../data/mockRetailPoints';
import { vendorById } from '../../data/mockVendors';
import { useToast } from '../../context/ToastContext';
import { cx, formatDate, formatDateTime, formatRand } from '../../utils/format';

/** Return detail with printerless return pass, progress and refund breakdown (Stitch "Return Detail"). */
export default function ReturnDetailPage() {
  const { returnId } = useParams();
  const { toast } = useToast();
  const { data, loading, error } = useAsync(() => getReturn(returnId), [returnId]);
  const [ret, setRet] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  usePageTitle(`Return ${returnId}`);
  const r = ret ?? data;

  if (error) return <AccountPage title="Return not found"><EmptyState icon="assignment_return" title="We couldn't find that return" action={<Button to="/account/returns">Back to returns</Button>} /></AccountPage>;

  const cancel = async () => {
    setCancelling(true);
    try {
      setRet(await cancelReturn(returnId));
      toast('Return request cancelled.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setCancelling(false);
      setConfirm(false);
    }
  };

  const item = r?.items[0];
  const rp = r?.dropOff.method === 'retail-point' && retailPointById[r.dropOff.retailPointId];
  const step = r ? RETURN_STEPS.indexOf(r.status) : -1;
  const canCancel = r && ['Requested', 'Authorised'].includes(r.status);

  return (
    <AccountPage
      crumbs={[{ label: 'Returns', to: '/account/returns' }, { label: returnId }]}
      title={`Return #${returnId}`}
      description={r ? `Requested ${formatDate(r.requestedAt)} · From order #${r.orderId}` : 'Loading…'}
      actions={r && (
        <>
          <StatusBadge status={r.status} />
          {canCancel && <Button variant="secondary" size="sm" onClick={() => setConfirm(true)}>Cancel return</Button>}
        </>
      )}
    >
      {loading || !r ? (
        <Skeleton className="h-64" />
      ) : (
        <>
          {r.status !== 'Cancelled' && (
            <ol className="grid grid-cols-3 sm:grid-cols-6 gap-sm" aria-label="Return progress">
              {RETURN_STEPS.map((s, i) => (
                <li key={s} aria-current={i === step ? 'step' : undefined} className="flex flex-col gap-xs">
                  <span className={cx('h-1.5 rounded-full transition-colors duration-surface-enter', i <= step ? 'bg-primary' : 'bg-border')} />
                  <span className={cx('font-label text-label', i <= step ? 'text-on-surface' : 'text-logo-slate')}>{s}</span>
                </li>
              ))}
            </ol>
          )}

          {r.status === 'Authorised' && rp && (
            <section className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-xl items-center bg-surface border-2 border-primary rounded-md p-lg sm:p-xl animate-rise-in">
              <div className="space-y-sm">
                <p className="font-label text-label text-primary">Printerless return pass</p>
                <h2 className="font-title text-title-md text-on-surface">Drop off at {rp.name}</h2>
                <p className="font-body text-body-sm text-logo-slate">{rp.address} · {rp.hours}</p>
                <p className="font-body text-body-sm text-on-surface">Pack the item securely. Show this code at the counter and keep the drop-off receipt we send you.</p>
              </div>
              <PassCode code={r.id} label="Return code" />
            </section>
          )}
          {r.status === 'Requested' && (
            <p className="flex items-start gap-sm rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface"><Icon name="hourglass_top" className="text-title-md text-primary" />We're reviewing your request. Your return pass appears here once it is authorised.</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
              <h2 className="font-title text-title-md text-on-surface mb-md">Returned item</h2>
              <div className="flex gap-md">
                <img src={productById[item.productId]?.images[0]} alt="" className="w-16 h-16 rounded object-cover bg-muted shrink-0" />
                <div className="min-w-0 font-body text-body-sm">
                  <p className="text-body-medium text-on-surface">{item.name}</p>
                  <p className="text-logo-slate">Qty {item.qty}{item.variant && ` · ${item.variant}`} · {vendorById[item.vendorId]?.name}</p>
                </div>
              </div>
              <dl className="mt-lg space-y-xs font-body text-body-sm">
                <div><dt className="inline text-logo-slate">Reason: </dt><dd className="inline text-on-surface">{RETURN_REASONS.find((x) => x.value === r.reason)?.label}</dd></div>
                <div><dt className="inline text-logo-slate">Condition: </dt><dd className="inline text-on-surface">{r.condition}</dd></div>
                {r.notes && <div><dt className="inline text-logo-slate">Notes: </dt><dd className="inline text-on-surface">{r.notes}</dd></div>}
                {r.photos?.length > 0 && <div><dt className="inline text-logo-slate">Photos: </dt><dd className="inline text-on-surface">{r.photos.length} attached</dd></div>}
              </dl>
            </section>
            <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
              <h2 className="font-title text-title-md text-on-surface mb-md">Refund</h2>
              <dl className="space-y-xs font-body text-body-sm">
                <div className="flex justify-between"><dt className="text-logo-slate">Item value</dt><dd className="tabular-nums">{formatRand(item.price * item.qty)}</dd></div>
                <div className="flex justify-between"><dt className="text-logo-slate">Drop-off</dt><dd>{rp ? 'Free' : 'Courier'}</dd></div>
                <div className="flex justify-between pt-xs border-t border-border font-title text-body-medium"><dt>Refund to {r.refundTo === 'wallet' ? 'Martify Wallet' : 'original payment'}</dt><dd className="tabular-nums">{formatRand(r.refundAmount)}</dd></div>
              </dl>
              <p className="mt-md font-label text-label text-logo-slate">Final amount is confirmed after inspection at the distribution centre and includes your share of any discount or delivery fee.</p>
            </section>
          </div>

          <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
            <h2 className="font-title text-title-md text-on-surface mb-md">History</h2>
            <ul className="border-l-2 border-border pl-lg space-y-sm">
              {[...r.history].reverse().map((h) => (
                <li key={h.status + h.at} className="font-body text-body-sm"><span className="text-on-surface">{h.status}</span><span className="text-logo-slate tabular-nums"> · {formatDateTime(h.at)}</span></li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel this return?" size="sm">
        <p className="font-body text-body-sm text-logo-slate mb-lg">You can start a new request later if you're still within the return window.</p>
        <div className="flex justify-end gap-sm">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Keep return</Button>
          <Button variant="danger" loading={cancelling} onClick={cancel}>Cancel return</Button>
        </div>
      </Modal>
    </AccountPage>
  );
}
