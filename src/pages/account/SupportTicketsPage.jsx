import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { shopApi } from '../../services/shopApi';
import { TICKET_STATUS } from '../../utils/status';
import { formatDate } from '../../utils/format';

/** Account › Support tickets. */
export default function SupportTicketsPage() {
  usePageTitle('Support Tickets');
  const query = useAsync(() => shopApi.tickets(), []);
  return (
    <AccountPage title="Support Tickets" description="Questions and problems you have sent to Martify Support." actions={<Button icon="add" to="/account/tickets/new">New ticket</Button>}>
      <AsyncState query={query}>
        {({ items }) => items.length === 0 ? (
          <EmptyState icon="support_agent" title="No tickets yet" action={<Button to="/account/tickets/new">Create a ticket</Button>}>If you need help with an order, a payment or your account, create a ticket and we will reply here.</EmptyState>
        ) : (
          <ul className="divide-y divide-border bg-surface border border-border rounded-md">
            {items.map((t) => (
              <li key={t.id}>
                <Link to={`/account/tickets/${t.reference}`} className="flex flex-wrap items-center justify-between gap-md px-lg py-md hover:bg-muted/50 transition-colors duration-state-change">
                  <span className="min-w-0">
                    <span className="block font-title text-body-medium text-on-surface">{t.subject}</span>
                    <span className="block font-label text-label text-logo-slate">{t.reference} · {t.category}{t.orderNumber && ` · Order ${t.orderNumber}`} · Updated {formatDate(t.updatedAt)}</span>
                  </span>
                  <Badge tone={TICKET_STATUS[t.status].tone} size="sm">{TICKET_STATUS[t.status].label}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
    </AccountPage>
  );
}
