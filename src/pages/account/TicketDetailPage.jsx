import { useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { shopApi } from '../../services/shopApi';
import { TICKET_STATUS } from '../../utils/status';
import { useToast } from '../../context/ToastContext';
import { cx, formatDateTime } from '../../utils/format';

/** Account › Ticket: the conversation with Martify Support, with a reply box. */
export default function TicketDetailPage() {
  const { ticketId } = useParams();
  usePageTitle(`Ticket ${ticketId}`);
  const { toast } = useToast();
  const query = useAsync(() => shopApi.ticket(ticketId), [ticketId]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await shopApi.replyTicket(ticketId, message);
      setMessage('');
      toast('Reply sent.');
      query.reload();
    } catch (err) {
      setError(err.fields?.message ?? err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <AccountPage title={`Ticket ${ticketId}`} crumbs={[{ label: 'Support Tickets', to: '/account/tickets' }, { label: ticketId }]}>
      <AsyncState query={query}>
        {(t) => (
          <>
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div>
                <h2 className="font-title text-title-md text-on-surface">{t.subject}</h2>
                <p className="font-label text-label text-logo-slate">{t.category}{t.orderNumber && ` · Order ${t.orderNumber}`} · Opened {formatDateTime(t.createdAt)}</p>
              </div>
              <Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>
            </div>
            <ol className="space-y-md" aria-label="Messages">
              {t.messages.map((m) => (
                <li key={m.id} className={cx('max-w-[90%] rounded-md p-md font-body text-body-sm', m.from === 'customer' ? 'ml-auto bg-primary text-on-primary' : 'bg-muted text-on-surface')}>
                  <p className="font-label text-label opacity-80 mb-xs">{m.from === 'customer' ? 'You' : m.author} · {formatDateTime(m.createdAt)}</p>
                  <p className="whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ol>
            {t.status === 'CLOSED' ? (
              <p className="rounded-md bg-muted px-lg py-md font-body text-body-sm text-logo-slate">This ticket is closed. <a className="text-primary underline" href="/account/tickets/new">Create a new ticket</a> if you still need help.</p>
            ) : (
              <form onSubmit={send} noValidate className="space-y-md">
                <Field as="textarea" rows={4} label="Your reply" value={message} onChange={(e) => setMessage(e.target.value)} error={error} />
                <div className="flex justify-end"><Button type="submit" loading={sending} disabled={!message.trim()}>Send reply</Button></div>
              </form>
            )}
          </>
        )}
      </AsyncState>
    </AccountPage>
  );
}
