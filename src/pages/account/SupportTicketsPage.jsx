import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getTickets } from '../../services/accountApi';
import { TICKET_CATEGORIES } from '../../data/mockAccount';
import { formatDateTime } from '../../utils/format';

/** Account › Support tickets (Stitch "Support Tickets"). */
export default function SupportTicketsPage() {
  usePageTitle('Support Tickets');
  const { data, loading } = useAsync(() => getTickets(), []);

  return (
    <AccountPage title="Support tickets" description="Messages with the Martify support team about your orders and account." actions={<Button icon="add" to="/account/tickets/new">New ticket</Button>}>
      {loading ? (
        <div className="space-y-md">{[0, 1].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : !data?.length ? (
        <EmptyState icon="support_agent" title="No support tickets" action={<Button to="/account/tickets/new">Contact support</Button>}>Most answers are in the <Link to="/help" className="text-primary underline">Help Centre</Link>.</EmptyState>
      ) : (
        <ul className="space-y-md">
          {data.map((t, i) => {
            const last = t.messages[t.messages.length - 1];
            return (
              <li key={t.id} className="stagger-item" style={{ '--i': i }}>
                <Link to={`/account/tickets/${t.id}`} className="block bg-surface border border-border rounded-md p-lg sm:p-xl hover:border-primary transition-colors duration-state-change">
                  <div className="flex flex-wrap items-center gap-sm mb-xs">
                    <span className="font-label text-label text-logo-slate tabular-nums">#{t.id}</span>
                    <StatusBadge status={t.status} size="sm" />
                    <span className="font-label text-label text-logo-slate ml-auto">Updated {formatDateTime(t.updatedAt)}</span>
                  </div>
                  <p className="font-title text-body-medium text-on-surface">{t.subject}</p>
                  <p className="font-label text-label text-logo-slate mb-sm">{TICKET_CATEGORIES.find((c) => c.value === t.category)?.label}{t.orderId && ` · Order #${t.orderId}`}</p>
                  <p className="font-body text-body-sm text-logo-slate line-clamp-2"><span className="text-on-surface">{last.from === 'staff' ? last.author : 'You'}:</span> {last.body}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AccountPage>
  );
}
