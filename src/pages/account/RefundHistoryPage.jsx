import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import StatusBadge from '../../components/portal/StatusBadge';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getRefunds } from '../../services/accountApi';
import { formatDate, formatRand } from '../../utils/format';

/** Account › Refund history (Stitch "Refund History"). Table on desktop, cards on phones. */
export default function RefundHistoryPage() {
  usePageTitle('Refund History');
  const { data, loading } = useAsync(() => getRefunds(), []);
  const year = new Date().getFullYear();
  const done = (data ?? []).filter((r) => r.status !== 'Pending');
  const totalYear = done.filter((r) => new Date(r.createdAt).getFullYear() === year).reduce((s, r) => s + r.amount, 0);
  const pending = (data ?? []).filter((r) => r.status === 'Pending').reduce((s, r) => s + r.amount, 0);

  return (
    <AccountPage title="Refund history" description="Completed and pending refunds to your Martify Wallet and payment methods.">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        <StatCard index={0} icon="currency_exchange" label={`Refunded in ${year}`} value={formatRand(totalYear)} />
        <StatCard index={1} icon="hourglass_top" label="Pending" value={formatRand(pending)} hint="Paid after inspection" />
        <StatCard index={2} icon="bolt" label="Wallet refunds" value="Instant" hint="Once inspection is done" />
      </div>
      {loading ? (
        <Skeleton className="h-48" />
      ) : !data?.length ? (
        <EmptyState icon="currency_exchange" title="No refunds yet" />
      ) : (
        <div className="bg-surface border border-border rounded-md overflow-hidden">
          <table className="w-full text-left font-body text-body-sm hidden md:table">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>{['Refund', 'Return / order', 'Date', 'Destination', 'Status', 'Amount'].map((h) => <th key={h} scope="col" className={`px-lg py-md font-normal ${h === 'Amount' ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r) => (
                <tr key={r.id}>
                  <td className="px-lg py-md tabular-nums">#{r.id}</td>
                  <td className="px-lg py-md">{r.returnId ? <Link to={`/account/returns/${r.returnId}`} className="text-primary hover:underline">#{r.returnId}</Link> : <span>#{r.orderId}</span>}</td>
                  <td className="px-lg py-md">{formatDate(r.createdAt)}</td>
                  <td className="px-lg py-md">{r.destination}</td>
                  <td className="px-lg py-md"><StatusBadge status={r.status} size="sm" /></td>
                  <td className="px-lg py-md text-right tabular-nums font-medium">{formatRand(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="md:hidden divide-y divide-border">
            {data.map((r) => (
              <li key={r.id} className="p-lg flex items-start justify-between gap-md">
                <div className="min-w-0">
                  <p className="font-body text-body-medium tabular-nums">#{r.id}</p>
                  <p className="font-label text-label text-logo-slate">{formatDate(r.createdAt)} · {r.destination}</p>
                  <p className="font-label text-label text-logo-slate">{r.returnId ? `Return #${r.returnId}` : `Order #${r.orderId}`}</p>
                </div>
                <div className="text-right space-y-xs">
                  <p className="font-body text-body-medium tabular-nums">{formatRand(r.amount)}</p>
                  <StatusBadge status={r.status} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AccountPage>
  );
}
