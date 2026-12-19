import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Field from '../../components/ui/Field';
import { getAdminTickets, getStaff, replyTicket, resendCollectionPin, updateTicket } from '../../services/adminApi';
import { cx, formatDateTime } from '../../utils/format';

/** Customer support queue (Stitch "Customer Support Queue"). */
export default function AdminSupportPage() {
  usePageTitle('Customer Support');
  const { data, loading, reload } = useAsync(() => getAdminTickets(), []);
  const team = useAsync(() => getStaff(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [msg, setMsg] = useState('');
  const [internal, setInternal] = useState(false);
  const t = data?.find((x) => x.id === openId);
  const agents = (team.data?.staff ?? []).filter((s) => ['super-admin', 'marketplace-admin', 'finance-admin'].includes(s.role) && s.status === 'Active');

  const send = async (e) => {
    e.preventDefault();
    if (await run('send', () => replyTicket(t.id, msg, { internal }), internal ? 'Note added.' : 'Reply sent to the customer.')) { setMsg(''); reload(); }
  };

  const columns = [
    { key: 'id', header: 'Ticket', render: (x) => <span className="tabular-nums">{x.id}</span> },
    { key: 'subject', header: 'Subject', render: (x) => <div><p className="text-on-surface max-w-[280px] truncate">{x.subject}</p><p className="font-label text-label text-logo-slate">{x.customer} · {x.category}</p></div> },
    { key: 'priority', header: 'Priority', render: (x) => <StatusBadge status={x.priority} size="sm" /> },
    { key: 'assignee', header: 'Assigned to', render: (x) => x.assignee ?? <span className="text-logo-slate">Unassigned</span> },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
    { key: 'updatedAt', header: 'Updated', render: (x) => <span className="tabular-nums text-logo-slate whitespace-nowrap">{formatDateTime(x.updatedAt)}</span> },
  ];

  return (
    <PortalPage title="Customer support" description="Tickets from the help centre and account pages.">
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(x) => { setOpenId(x.id); setMsg(''); setInternal(false); }} minWidth={860} searchText={(x) => `${x.id} ${x.subject} ${x.customer} ${x.orderId}`} searchPlaceholder="Ticket, customer or order"
        filters={[
          { value: 'open', label: 'Open', test: (x) => x.status === 'Open' },
          { value: 'unassigned', label: 'Unassigned', test: (x) => !x.assignee && x.status !== 'Resolved' },
          { value: 'waiting', label: 'Awaiting customer', test: (x) => x.status === 'Awaiting customer' },
          { value: 'resolved', label: 'Resolved', test: (x) => x.status === 'Resolved' },
          { value: 'all', label: 'All' },
        ]} />
      <Drawer padded open={Boolean(t)} onClose={() => setOpenId(null)} title={t ? `${t.id} · ${t.customer}` : ''} width="max-w-xl">
        {t && (
          <div className="space-y-lg">
            <p className="font-body text-body-medium text-on-surface">{t.subject}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
              <Field as="select" label="Status" value={t.status} onChange={async (e) => { if (await run('st', () => updateTicket(t.id, { status: e.target.value }))) reload(); }}>{['Open', 'Awaiting customer', 'Resolved'].map((s) => <option key={s}>{s}</option>)}</Field>
              <Field as="select" label="Priority" value={t.priority} onChange={async (e) => { if (await run('pr', () => updateTicket(t.id, { priority: e.target.value }))) reload(); }}>{['Low', 'Normal', 'High', 'Urgent'].map((s) => <option key={s}>{s}</option>)}</Field>
              <Field as="select" label="Assigned to" value={t.assignee ?? ''} onChange={async (e) => { if (await run('as', () => updateTicket(t.id, { assignee: e.target.value || null }))) reload(); }}>
                <option value="">Unassigned</option>{agents.map((a) => <option key={a.id}>{a.name}</option>)}
              </Field>
            </div>
            {t.orderId && (
              <div className="flex flex-wrap items-center gap-sm">
                <Link to={`/admin/orders?open=${t.orderId}`} className="font-navigation text-navigation text-primary hover:underline">Order #{t.orderId}</Link>
                {t.category === 'Collection' && <Button size="sm" variant="secondary" icon="sms" loading={busy === 'pin'} onClick={() => run('pin', () => resendCollectionPin(t.orderId), 'Collection PIN sent again (by email until SMS is set up).')}>Resend collection PIN</Button>}
              </div>
            )}
            <ol className="space-y-md">
              {t.messages.map((m, i) => (
                <li key={i} className={cx('rounded-md p-md font-body text-body-sm', m.from === 'customer' ? 'bg-muted mr-xl' : m.from === 'note' ? 'border border-dashed border-border ml-xl' : 'bg-primary text-on-primary ml-xl')}>
                  <p className={cx('font-label text-label mb-xs', m.from === 'agent' ? 'text-border' : 'text-logo-slate')}>{m.from === 'customer' ? t.customer : m.from === 'note' ? `Internal note · ${m.by}` : m.by ?? 'Martify support'} · {formatDateTime(m.at)}</p>
                  <p className="whitespace-pre-line">{m.body}</p>
                </li>
              ))}
            </ol>
            <form onSubmit={send} className="space-y-sm" noValidate>
              <Field as="textarea" rows={3} label={internal ? 'Internal note (staff only)' : 'Reply to customer'} value={msg} onChange={(e) => setMsg(e.target.value)} />
              <div className="flex items-center justify-between gap-sm">
                <label className="inline-flex items-center gap-xs font-body text-body-sm"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="rounded text-primary focus:ring-primary" />Internal note</label>
                <Button type="submit" loading={busy === 'send'} disabled={!msg.trim()}>{internal ? 'Add note' : 'Send reply'}</Button>
              </div>
            </form>
          </div>
        )}
      </Drawer>
    </PortalPage>
  );
}
