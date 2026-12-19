import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import { createTicket } from '../../services/accountApi';
import { getMyOrders } from '../../services/apiStubs';
import { TICKET_CATEGORIES } from '../../data/mockAccount';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRand } from '../../utils/format';

const MAX_FILES = 3;

/** Open a new support ticket, optionally linked to an order (Stitch "New Ticket"). */
export default function NewTicketPage() {
  usePageTitle('New Ticket');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: orders } = useAsync(() => getMyOrders(), []);
  const [form, setForm] = useState({ category: params.get('category') ?? '', orderId: params.get('order') ?? '', subject: '', message: '' });
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const addFiles = (list) => {
    const ok = [...list].filter((f) => /^(image\/(png|jpe?g)|application\/pdf)$/.test(f.type) && f.size <= 10 * 1024 * 1024);
    if (ok.length < list.length) toast('Only PNG, JPG or PDF files up to 10 MB.', { tone: 'error' });
    setFiles((fs) => [...fs, ...ok].slice(0, MAX_FILES));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.category) errs.category = 'Choose a topic.';
    if (!form.subject.trim()) errs.subject = 'Add a short subject.';
    if (form.message.trim().length < 10) errs.message = 'Tell us a bit more (10 characters or more).';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const t = await createTicket({ ...form, attachments: files });
      toast(`Ticket ${t.id} sent. We'll reply here and by email.`);
      navigate(`/account/tickets/${t.id}`, { replace: true });
    } catch (err) {
      toast(err.message, { tone: 'error' });
      setSaving(false);
    }
  };

  return (
    <AccountPage crumbs={[{ label: 'Support tickets', to: '/account/tickets' }, { label: 'New ticket' }]} title="Contact support" description="Tell us what's going on and we'll get back to you by email and here.">
      <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl grid grid-cols-1 sm:grid-cols-2 gap-lg">
        <Field as="select" label="Topic" value={form.category} onChange={set('category')} error={errors.category} required>
          <option value="">Choose a topic</option>
          {TICKET_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Field>
        <Field as="select" label="Related order (optional)" value={form.orderId} onChange={set('orderId')}>
          <option value="">Not about a specific order</option>
          {(orders ?? []).map((o) => <option key={o.id} value={o.id}>#{o.id} · {formatDate(o.placedAt)} · {formatRand(o.totals.total)}</option>)}
        </Field>
        <Field className="sm:col-span-2" label="Subject" maxLength={120} value={form.subject} onChange={set('subject')} error={errors.subject} required />
        <Field as="textarea" rows={6} className="sm:col-span-2" label="Message" value={form.message} onChange={set('message')} error={errors.message} required />
        <div className="sm:col-span-2">
          <p className="font-label text-label text-on-surface mb-xs">Attachments (optional)</p>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={files.length >= MAX_FILES} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
            className="w-full flex flex-col items-center gap-xs rounded-md border-2 border-dashed border-border p-lg text-logo-slate hover:border-primary hover:text-primary disabled:opacity-50 transition-colors duration-state-change">
            <Icon name="upload_file" className="text-section-display" />
            <span className="font-body text-body-sm">Add photos or receipts</span>
            <span className="font-label text-label">PNG, JPG or PDF up to 10 MB · max {MAX_FILES}</span>
          </button>
          <input ref={fileRef} type="file" hidden multiple accept="image/png,image/jpeg,application/pdf" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          {files.length > 0 && (
            <ul className="mt-sm flex flex-wrap gap-sm">
              {files.map((f) => (
                <li key={f.name + f.size} className="inline-flex items-center gap-xs rounded-full bg-muted pl-md pr-xs py-xs font-label text-label animate-scale-in">
                  <Icon name="attach_file" className="text-body-sm" />{f.name}
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((fs) => fs.filter((x) => x !== f))} className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-surface"><Icon name="close" className="text-body-sm" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sm:col-span-2 flex justify-end gap-sm pt-md border-t border-border">
          <Button variant="ghost" to="/account/tickets">Cancel</Button>
          <Button type="submit" loading={saving} icon="send">Send ticket</Button>
        </div>
      </form>
    </AccountPage>
  );
}
