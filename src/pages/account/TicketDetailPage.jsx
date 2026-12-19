import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getTicket, replyToTicket, resolveTicket } from '../../services/accountApi';
import { useToast } from '../../context/ToastContext';
import { cx, formatDate, formatDateTime } from '../../utils/format';

/** Ticket conversation with reply box (Stitch "Ticket Detail"). */
export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const { toast } = useToast();
  const { data, loading, error } = useAsync(() => getTicket(ticketId), [ticketId]);
  const [ticket, setTicket] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const t = ticket ?? data;
  usePageTitle(`Ticket ${ticketId}`);

  useEffect(() => { if (ticket) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [ticket]);

  if (error) return <AccountPage title="Ticket not found"><EmptyState icon="support_agent" title="We couldn't find that ticket" action={<Button to="/account/tickets">Back to tickets</Button>} /></AccountPage>;

  const send = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      setTicket(await replyToTicket(ticketId, reply));
      setReply('');
      toast('Reply sent to Martify Support.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setSending(false);
    }
  };

  const resolve = async () => {
    setTicket(await resolveTicket(ticketId));
    toast('Ticket marked as resolved.');
  };

  return (
    <AccountPage
      crumbs={[{ label: 'Support tickets', to: '/account/tickets' }, { label: `#${ticketId}` }]}
      title={t?.subject ?? 'Loading…'}
      description={t && <>#{t.id}{t.orderId && <> · Order <Link to={`/account/orders/${t.orderId}`} className="text-primary hover:underline">#{t.orderId}</Link></>} · Opened {formatDate(t.createdAt)}</>}
      actions={t && (
        <>
          <StatusBadge status={t.status} />
          {t.status !== 'Resolved' && <Button variant="secondary" size="sm" icon="check_circle" onClick={resolve}>Mark as resolved</Button>}
        </>
      )}
    >
      {loading || !t ? (
        <Skeleton className="h-64" />
      ) : (
        <>
          <ol className="space-y-lg" aria-label="Conversation">
            {t.messages.map((m, i) => {
              const mine = m.from === 'customer';
              return (
                <li key={m.id} className={cx('flex gap-md stagger-item', mine && 'flex-row-reverse')} style={{ '--i': i }}>
                  <span className={cx('w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 font-label text-label', mine ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary')} aria-hidden="true">
                    {mine ? m.author.split(' ').map((w) => w[0]).join('') : <Icon name="support_agent" className="text-title-md" />}
                  </span>
                  <div className={cx('max-w-[85%] sm:max-w-[75%] rounded-lg p-lg', mine ? 'bg-muted rounded-tr-sm' : 'bg-surface border border-border rounded-tl-sm')}>
                    <p className="font-label text-label text-logo-slate mb-xs">
                      <span className="text-on-surface font-medium">{mine ? `${m.author} (you)` : m.author}</span>{m.role && ` · ${m.role}`} · {formatDateTime(m.at)}
                    </p>
                    <p className="font-body text-body-sm text-on-surface whitespace-pre-line">{m.body}</p>
                    {m.attachments?.length > 0 && (
                      <ul className="mt-sm flex flex-wrap gap-xs">
                        {m.attachments.map((a) => <li key={a} className="inline-flex items-center gap-xs rounded-full bg-surface border border-border px-sm py-xs font-label text-label"><Icon name="attach_file" className="text-body-sm" />{a}</li>)}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <div ref={endRef} />
          {t.status === 'Resolved' ? (
            <p className="rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface">This ticket is resolved. Reply below if you still need help and we'll reopen it.</p>
          ) : null}
          <form onSubmit={send} className="bg-surface border border-border rounded-md p-lg space-y-md">
            <label htmlFor="reply" className="font-navigation text-navigation text-on-surface">Write a reply</label>
            <textarea id="reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e); }} className="mf-input w-full rounded-md border border-border px-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0" />
            <div className="flex items-center justify-between gap-md">
              <span className="hidden sm:inline font-label text-label text-logo-slate">Ctrl/⌘ + Enter to send</span>
              <Button type="submit" icon="send" loading={sending} disabled={!reply.trim()}>Send reply</Button>
            </div>
          </form>
        </>
      )}
    </AccountPage>
  );
}
