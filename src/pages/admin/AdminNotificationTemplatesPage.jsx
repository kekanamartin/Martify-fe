import { useRef, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Field from '../../components/ui/Field';
import { getTemplates, saveTemplate } from '../../services/adminApi';

const SAMPLE = {
  first_name: 'Claire', order_id: 'MTF-89451', order_total: 'R2 399.00', otp: '482913', retail_point: 'Rosebank Corner Store', collection_pin: '7351',
  hold_until: '23 Dec 2026', tracking_id: 'MTF-TRK-700120', tracking_url: 'martify.co.za/track-order', return_id: 'RET-4109', return_code: 'R4109', refund_amount: 'R749.00',
  refund_method: 'card', store_name: 'Klang Audio Lab', payout_id: 'PAY-2026-119', payout_amount: 'R4 200.00', account_last4: '7712', product_name: 'RoomSync Compact Speaker', stock_level: '4',
};
const fill = (text) => (text ?? '').replace(/{{\s*(\w+)\s*}}/g, (m, k) => SAMPLE[k] ?? m);

/** Notification templates (Stitch "Notification Templates"): email and SMS messages with variables and a live preview. */
export default function AdminNotificationTemplatesPage() {
  usePageTitle('Notification Templates');
  const { data, loading, reload } = useAsync(() => getTemplates(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const bodyRef = useRef(null);
  const sms = form?.channel === 'SMS';
  const smsParts = sms ? Math.max(1, Math.ceil(fill(form.body).length / 160)) : 0;

  const insert = (v) => {
    const el = bodyRef.current;
    const at = el?.selectionStart ?? form.body.length;
    const body = `${form.body.slice(0, at)}{{${v}}}${form.body.slice(at)}`;
    setForm({ ...form, body });
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + v.length + 4, at + v.length + 4); });
  };
  const save = async (e) => {
    e.preventDefault();
    if (await run('save', () => saveTemplate(form), 'Template saved.')) { setForm(null); reload(); }
  };

  const columns = [
    { key: 'name', header: 'Template', render: (t) => <span className="text-on-surface">{t.name}</span> },
    { key: 'channel', header: 'Channel', render: (t) => <Badge tone="outline" size="sm">{t.channel}</Badge> },
    { key: 'trigger', header: 'Sent when', render: (t) => <span className="text-logo-slate">{t.trigger}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} size="sm" /> },
  ];

  return (
    <PortalPage title="Notification templates" description="SMS is mocked (sent as email) until the SMS provider is chosen." actions={<Button icon="add" onClick={() => setForm({ name: '', channel: 'Email', trigger: '', subject: '', body: '', status: 'Draft' })}>New template</Button>}>
      <DataTable columns={columns} rows={data?.templates ?? []} loading={loading} onRowClick={(t) => setForm({ ...t })} searchText={(t) => `${t.name} ${t.trigger}`} searchPlaceholder="Template or trigger"
        filters={[{ value: 'all', label: 'All' }, { value: 'Email', label: 'Email', test: (t) => t.channel.includes('Email') }, { value: 'SMS', label: 'SMS', test: (t) => t.channel.includes('SMS') }]} />
      <Drawer padded open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? form.name : 'New template'} width="max-w-2xl">
        {form && data && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Field label="Sent when" value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} />
              <Field as="select" label="Channel" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>{['Email', 'SMS', 'SMS + Email'].map((c) => <option key={c}>{c}</option>)}</Field>
              <Field as="select" label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{['Active', 'Draft'].map((c) => <option key={c}>{c}</option>)}</Field>
            </div>
            {!sms && <Field label="Email subject" value={form.subject ?? ''} onChange={(e) => setForm({ ...form, subject: e.target.value })} />}
            <Field ref={bodyRef} as="textarea" rows={6} label="Message" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} hint={sms ? `${fill(form.body).length} characters · ${smsParts} SMS part${smsParts > 1 ? 's' : ''}` : undefined} />
            <div>
              <p className="font-label text-label text-logo-slate mb-xs">Insert a variable</p>
              <div className="flex flex-wrap gap-xs">{data.variables.map((v) => <button key={v} type="button" onClick={() => insert(v)} className="rounded-full bg-muted px-sm py-[2px] font-label text-label hover:bg-border">{`{{${v}}}`}</button>)}</div>
            </div>
            <section className="rounded-md border border-border p-md bg-muted/40">
              <p className="font-label text-label text-logo-slate mb-xs">Preview with sample data</p>
              {!sms && <p className="font-body text-body-medium mb-xs">{fill(form.subject)}</p>}
              <p className="font-body text-body-sm whitespace-pre-line">{fill(form.body)}</p>
            </section>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Save template</Button></div>
          </form>
        )}
      </Drawer>
    </PortalPage>
  );
}
