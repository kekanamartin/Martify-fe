import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Switch from '../../components/ui/Switch';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';

/** The edit form, mounted fresh for each template. */
function TemplateForm({ template, onClose, onSaved }) {
  const { toast } = useToast();
  const [f, setF] = useState({ subject: template.subject, body: template.body, sendEmail: template.sendEmail, sendInApp: template.sendInApp, active: template.active });
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await shopApi.adminSaveTemplate(template.key, f);
      toast('Template saved.');
      onSaved();
    } catch (err) {
      setError(err.fields?.body ?? err.fields?.subject ?? err.message);
    } finally {
      setBusy(false);
    }
  };
  const showPreview = async () => {
    try { setPreview(await shopApi.adminPreviewTemplate(template.key, { subject: f.subject, body: f.body })); } catch (err) { setError(err.message); }
  };

  return (
    <form onSubmit={save} noValidate className="p-xl space-y-lg">
      <Field label="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
      <Field as="textarea" rows={8} label="Message" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} error={error} hint={`You can use: ${template.variables.map((v) => `{{${v}}}`).join(', ')}`} />
      <div className="divide-y divide-border">
        <Switch label="Send email" checked={f.sendEmail} onChange={(v) => setF({ ...f, sendEmail: v })} />
        <Switch label="Show in the customer's notifications" checked={f.sendInApp} onChange={(v) => setF({ ...f, sendInApp: v })} />
        <Switch label="Template is on" checked={f.active} onChange={(v) => setF({ ...f, active: v })} />
      </div>
      {preview && <div className="rounded-md bg-muted p-lg font-body text-body-sm"><p className="font-label text-label text-logo-slate mb-xs">Preview with sample values</p><p className="font-medium">{preview.subject}</p><p className="whitespace-pre-line">{preview.body}</p></div>}
      <div className="flex justify-between gap-sm"><Button variant="secondary" onClick={showPreview}>Preview</Button><div className="flex gap-sm"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div></div>
    </form>
  );
}

/** Admin › Notification templates: edit the wording of customer, vendor and support messages. */
export default function AdminNotificationTemplatesPage() {
  usePageTitle('Notification Templates');
  const query = useAsync(() => shopApi.adminTemplates(), []);
  const [editing, setEditing] = useState(null);
  return (
    <PortalPage title="Notification templates" description="Edit the messages sent by email and shown in notifications. Placeholders in {{double braces}} are filled in automatically.">
      <AsyncState query={query} rows={5}>
        {({ items }) => (
          <ul className="divide-y divide-border bg-surface border border-border rounded-md">
            {items.map((t) => (
              <li key={t.key} className="flex flex-wrap items-center justify-between gap-md px-lg py-md">
                <div className="min-w-0">
                  <p className="font-title text-body-medium text-on-surface">{t.name} <span className="font-label text-label text-logo-slate">({t.key})</span></p>
                  <p className="font-label text-label text-logo-slate">{t.description}</p>
                  <p className="mt-xs flex gap-xs"><Badge tone={t.active ? 'success' : 'danger'} size="sm">{t.active ? 'On' : 'Off'}</Badge>{t.sendEmail && <Badge tone="info" size="sm">Email</Badge>}{t.sendInApp && <Badge tone="info" size="sm">In app</Badge>}</p>
                </div>
                <Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing(t)}>Edit</Button>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? editing.name : 'Template'} size="lg">
        {editing && <TemplateForm key={editing.key} template={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); query.reload(); }} />}
      </Modal>
    </PortalPage>
  );
}
