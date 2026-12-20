import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Pill from '../../components/ops/Pill';
import Section from '../../components/ops/Section';
import { customerLogistics } from '../../services/logisticsApi';
import { label } from '../../components/ops/status';
import { formatDateTime, formatRand } from '../../utils/format';

const STEPS = [['requestedAt', 'Request sent'], ['decidedAt', 'Approved or decided'], ['inTransitAt', 'On its way back to us'], ['receivedAt', 'Received and checked']];

/** Account › One return: what happens next, items, status, and the refund note. */
export default function ReturnDetailPage() {
  const { returnId } = useParams();
  usePageTitle(`Return ${returnId}`);
  const query = useAsync(() => customerLogistics.returnOne(returnId), [returnId]);
  const [run, busy] = useAction();
  return (
    <AccountPage title={`Return ${returnId}`} crumbs={[{ label: 'My returns', to: '/account/returns' }, { label: returnId }]}>
      <AsyncState query={query}>
        {(r) => (
          <div className="space-y-lg max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-md"><p className="font-body text-body-sm text-logo-slate">Order {r.orderNumber} · parcel {r.subOrderNumber}</p><Pill code={r.status} /></div>
            <Section title="What happens next">
              <p className="font-body text-body">
                {r.status === 'REQUESTED' && 'We are checking your request. We will tell you as soon as it is approved.'}
                {r.status === 'APPROVED' && (r.method === 'PICKUP' ? 'Approved. Please pack the item. A courier will collect it from your address.' : 'Approved. Please take the item to your chosen Retail Point and give them the reference above.')}
                {r.status === 'IN_TRANSIT' && 'Your item is on its way back to our warehouse.'}
                {r.status === 'RECEIVED' && 'We received and checked your item.'}
                {r.status === 'REJECTED' && 'This return was not approved.'}
                {r.status === 'CANCELLED' && 'This return was cancelled.'}
              </p>
              {r.decisionNote && <p className="font-body text-body-sm text-logo-slate">Message from us: {r.decisionNote}</p>}
              {r.refund ? (
                <p className="rounded-md bg-muted px-lg py-sm font-body text-body-sm">
                  {r.refund.status === 'COMPLETED' ? `Refunded ${formatRand(r.refund.amount)}` : r.refund.status === 'FAILED' ? `Your refund of ${formatRand(r.refund.amount)} is delayed. We are fixing it.` : `Your refund of ${formatRand(r.refund.amount)} is on its way`}
                  {r.refund.toWallet > 0 && r.refund.toOriginal > 0 ? `: ${formatRand(r.refund.toOriginal)} to your original payment and ${formatRand(r.refund.toWallet)} to your Martify wallet.` : r.refund.toWallet > 0 ? ' to your Martify wallet.' : ' to your original payment method.'}
                  {r.refund.delivery > 0 ? ` This includes ${formatRand(r.refund.delivery)} delivery.` : ''} <Link to="/account/refunds" className="text-primary underline">Refund history</Link>
                </p>
              ) : r.status !== 'REJECTED' && r.status !== 'CANCELLED' && <p className="rounded-md bg-muted px-lg py-sm font-body text-body-sm">Your refund is sent as soon as we receive and check the item.</p>}
            </Section>
            <Section title="Details">
              <dl className="grid sm:grid-cols-2 gap-md font-body text-body-sm">
                <div><dt className="text-logo-slate">Reason</dt><dd>{label(r.reason)}</dd></div>
                <div><dt className="text-logo-slate">How it comes back</dt><dd>{label(r.method)}</dd></div>
                {r.details && <div className="sm:col-span-2"><dt className="text-logo-slate">What you told us</dt><dd>{r.details}</dd></div>}
              </dl>
              <ul className="divide-y divide-border">{r.items.map((i) => <li key={i.id} className="py-sm flex justify-between gap-md font-body text-body-sm"><span>{i.name}</span><span className="tabular-nums">× {i.quantity}</span></li>)}</ul>
            </Section>
            <Section title="Progress">
              <ol className="border-l-2 border-border pl-lg space-y-sm">
                {STEPS.filter(([k]) => r[k]).map(([k, l]) => <li key={k} className="font-body text-body-sm"><span className="font-medium">{l}</span><span className="text-logo-slate tabular-nums"> · {formatDateTime(r[k])}</span></li>)}
              </ol>
            </Section>
            {r.status === 'REQUESTED' && <Button variant="secondary" icon="cancel" loading={busy === 'c'} onClick={async () => { if (await run('c', () => customerLogistics.cancelReturn(r.reference), 'Return cancelled.')) query.reload(); }}>Cancel this return</Button>}
          </div>
        )}
      </AsyncState>
    </AccountPage>
  );
}
