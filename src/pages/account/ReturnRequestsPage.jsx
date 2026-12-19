import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getReturns } from '../../services/accountApi';
import { RETURN_REASONS } from '../../data/mockAccount';
import { productById } from '../../data/mockProducts';
import { retailPointById } from '../../data/mockRetailPoints';
import { settings } from '../../data/mockSettings';
import { formatDate, formatRand } from '../../utils/format';

/** Account › Return requests (Stitch "Return Requests"). */
export default function ReturnRequestsPage() {
  usePageTitle('Return Requests');
  const { data, loading } = useAsync(() => getReturns(), []);

  return (
    <AccountPage title="Return requests" description="Track your returns, or drop off a parcel at any Martify Retail Point." actions={<Button icon="add" to="/account/returns/new">New return</Button>}>
      <p className="rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface">
        Change your mind within <strong>{settings.changeOfMindReturnDays} days</strong> of delivery, or return faulty goods within <strong>{settings.faultyReturnMonths} months</strong>. <Link to="/returns-policy" className="text-primary underline decoration-dotted">Returns policy</Link>
      </p>
      {loading ? (
        <div className="space-y-md">{[0, 1].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : !data?.length ? (
        <EmptyState icon="assignment_return" title="No returns yet" action={<Button to="/account/returns/new">Start a return</Button>} />
      ) : (
        <ul className="space-y-md">
          {data.map((r, i) => {
            const item = r.items[0];
            const rp = r.dropOff.method === 'retail-point' && retailPointById[r.dropOff.retailPointId];
            return (
              <li key={r.id} className="stagger-item bg-surface border border-border rounded-md p-lg sm:p-xl flex flex-col sm:flex-row gap-lg" style={{ '--i': i }}>
                <img src={productById[item.productId]?.images[0]} alt="" className="w-20 h-20 rounded-md object-cover bg-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-sm mb-xs">
                    <p className="font-title text-body-medium text-on-surface">Return #{r.id}</p>
                    <StatusBadge status={r.status} size="sm" />
                  </div>
                  <p className="font-body text-body-medium text-on-surface">{item.name}</p>
                  <p className="font-body text-body-sm text-logo-slate">
                    Order #{r.orderId} · {RETURN_REASONS.find((x) => x.value === r.reason)?.label} · Requested {formatDate(r.requestedAt)}
                  </p>
                  <p className="font-body text-body-sm text-logo-slate">
                    {rp ? `Drop-off: ${rp.name}` : 'Courier collection'} · Refund {formatRand(r.refundAmount)} to {r.refundTo === 'wallet' ? 'Martify Wallet' : 'original payment'}
                  </p>
                </div>
                <Button variant="secondary" size="sm" to={`/account/returns/${r.id}`} className="self-start shrink-0">{['Requested', 'Authorised'].includes(r.status) ? 'View return pass' : 'View details'}</Button>
              </li>
            );
          })}
        </ul>
      )}
    </AccountPage>
  );
}
