import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { shopApi } from '../../services/shopApi';
import { TICKET_STATUS } from '../../utils/status';
import { useToast } from '../../context/ToastContext';
import { cx, formatDateTime } from '../../utils/format';

/** Admin › Customer support: view, reply and close tickets. */
export default function AdminSupportPage() {
  usePageTitle('Customer Support');
  const { toast } = useToast();
  const [status, setStatus] = useState('');
  const [text, setText] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(text, 300).trim();
  const query = useAsync(() => shopApi.adminTickets({ status, q: q || undefined, page, pageSize: 15 }), [status, q, page]);
  const [openRef, setOpenRef] = useState(null);
  const detail = useAsync(() => (openRef ? shopApi.adminTicket(openRef) : Promise.resolve(null)), [openRef]);
  const [body, setBody] = useState('');
  const [close, setClose] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const afterChange = () => { detail.reload(); query.reload(); };
  const reply = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await shopApi.adminReplyTicket(openRef, { body, close });
      toast(close ? 'Reply sent and ticket closed.' : 'Reply sent.');
      setBody('');
      setClose(false);
      afterChange();
    } catch (err) {
      setError(err.fields?.body ?? err.message);
    } finally {
      setBusy(false);
    }
  };
  const closeOnly = async () => {
    try { await shopApi.adminCloseTicket(openRef); toast('Ticket closed.'); afterChange(); } catch (err) { toast(err.message, { tone: 'error' }); }
  };

  const counts = query.data?.counts ?? {};
  const columns = [
    { key: 'r', header: 'Ticket', render: (t) => <><span className="font-medium">{t.reference}</span><span className="block font-label text-label text-logo-slate">{t.category}</span></> },
    { key: 's', header: 'Subject', render: (t) => <>{t.subject}{t.orderNumber && <span className="block font-label text-label text-logo-slate">Order {t.orderNumber}</span>}</> },
    { key: 'c', header: 'Customer', render: (t) => <>{t.customer.name}<span className="block font-label text-label text-logo-slate">{t.customer.email}</span></> },
    { key: 'st', header: 'Status', render: (t) => <Badge tone={TICKET_STATUS[t.status].tone} size="sm">{TICKET_STATUS[t.status].label}</Badge> },
    { key: 'u', header: 'Updated', render: (t) => formatDateTime(t.updatedAt) },
  ];

  return (
    <PortalPage title="Customer support" description="Tickets from customers. Replying notifies the customer.">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-md">
        <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} tabs={[{ value: '', label: 'All' }, { value: 'OPEN', label: `Open${counts.OPEN != null ? ` (${counts.OPEN})` : ''}` }, { value: 'AWAITING_CUSTOMER', label: 'Waiting for customer' }, { value: 'CLOSED', label: 'Closed' }]} />
        <Field className="lg:w-80" label="Search" placeholder="Reference, subject, email or order" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} icon="search" />
      </div>
      <ServerTable columns={columns} query={query} onPage={setPage} onRowClick={(t) => setOpenRef(t.reference)} empty="No tickets" emptyText="Tickets customers create will show up here." />

      <Modal open={Boolean(openRef)} onClose={() => setOpenRef(null)} title={`Ticket ${openRef ?? ''}`} size="lg">
        <div className="p-xl space-y-lg">
          <AsyncState query={detail}>
            {(t) => t && (
              <>
                <div className="flex flex-wrap justify-between gap-md">
                  <div><p className="font-title text-body-medium">{t.subject}</p><p className="font-label text-label text-logo-slate">{t.customer.name} · {t.customer.email} · {t.category}{t.orderNumber && ` · Order ${t.orderNumber}`}</p></div>
                  <Badge tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Badge>
                </div>
                <ol className="space-y-md max-h-72 overflow-y-auto">
                  {t.messages.map((m) => <li key={m.id} className={cx('max-w-[90%] rounded-md p-md font-body text-body-sm', m.from === 'staff' ? 'ml-auto bg-primary text-on-primary' : 'bg-muted text-on-surface')}><p className="font-label text-label opacity-80 mb-xs">{m.author} · {formatDateTime(m.createdAt)}</p><p className="whitespace-pre-line">{m.body}</p></li>)}
                </ol>
                {t.status === 'CLOSED' ? <p className="font-body text-body-sm text-logo-slate">This ticket is closed.</p> : (
                  <form onSubmit={reply} noValidate className="space-y-md">
                    <Field as="textarea" rows={4} label="Reply to the customer" value={body} onChange={(e) => setBody(e.target.value)} error={error} />
                    <Checkbox label="Close the ticket after sending" checked={close} onChange={(e) => setClose(e.target.checked)} />
                    <div className="flex justify-between gap-sm"><Button variant="ghost" onClick={closeOnly}>Close without reply</Button><Button type="submit" loading={busy} disabled={!body.trim()}>Send reply</Button></div>
                  </form>
                )}
              </>
            )}
          </AsyncState>
        </div>
      </Modal>
    </PortalPage>
  );
}
