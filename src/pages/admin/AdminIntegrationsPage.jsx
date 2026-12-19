import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { createApiKey, getIntegrations, revokeApiKey, testWebhook } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

const SCOPES = ['orders:read', 'inventory:write', 'shipments:write', 'reports:read'];

/** API keys & webhooks (Stitch "API Keys & Webhooks"): PayFast, Shipday, email and SMS connections. */
export default function AdminIntegrationsPage() {
  usePageTitle('API Integrations');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getIntegrations(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [secret, setSecret] = useState(null);

  const create = async (e) => {
    e.preventDefault();
    const res = await run('key', () => createApiKey(form.name, form.scopes));
    if (res) { setForm(null); setSecret(res.secret); reload(); }
  };

  return (
    <PortalPage title="API integrations" description="Connections to payment, courier and messaging services, and keys for Martify's own devices." actions={<Button icon="key" onClick={() => setForm({ name: '', scopes: [] })}>Generate API key</Button>}>
      {loading ? <Skeleton className="h-64" /> : (
        <>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {data.integrations.map((i) => (
              <li key={i.id} className="bg-surface border border-border rounded-md p-lg space-y-sm">
                <div className="flex items-start justify-between gap-sm">
                  <div><h2 className="font-title text-title-md text-on-surface">{i.name}</h2><p className="font-body text-body-sm text-logo-slate">{i.purpose}</p></div>
                  <StatusBadge status={i.status} size="sm" />
                </div>
                <p className="font-label text-label text-logo-slate">Environment: {i.environment}{i.lastEvent ? ` · last event ${formatDateTime(i.lastEvent)}` : ''}</p>
                {i.webhook && <p className="font-label text-label break-all"><span className="text-logo-slate">Webhook </span><code>{i.webhook}</code></p>}
                {i.webhook && <Button size="sm" variant="secondary" loading={busy === i.id} onClick={() => run(i.id, () => testWebhook(i.id), (r) => `Webhook answered in ${r.ms} ms.`)}>Test webhook</Button>}
              </li>
            ))}
          </ul>
          <section className="bg-surface border border-border rounded-md overflow-hidden">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">API keys</h2>
            <ul className="divide-y divide-border">
              {data.keys.map((k) => (
                <li key={k.id} className="flex flex-col sm:flex-row sm:items-center gap-sm px-lg py-md">
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-body-medium text-on-surface">{k.name}</p>
                    <p className="font-label text-label text-logo-slate"><code>{k.prefix}…</code> · created {formatDateTime(k.createdAt)} · {k.lastUsedAt ? `used ${formatDateTime(k.lastUsedAt)}` : 'never used'}</p>
                    <div className="flex flex-wrap gap-xs mt-xs">{k.scopes.map((s) => <Badge key={s} tone="outline" size="sm">{s}</Badge>)}</div>
                  </div>
                  {k.status === 'Active' ? <Button size="sm" variant="danger" loading={busy === k.id} onClick={async () => { if (await run(k.id, () => revokeApiKey(k.id), 'Key revoked. Anything using it stops working.')) reload(); }}>Revoke</Button> : <StatusBadge status="Revoked" size="sm" />}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Generate an API key" size="sm">
        {form && (
          <form onSubmit={create} noValidate className="space-y-lg">
            <Field label="What will use this key?" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <fieldset className="space-y-xs"><legend className="font-label text-label text-logo-slate mb-xs">Permissions</legend>
              {SCOPES.map((s) => <Checkbox key={s} label={s} checked={form.scopes.includes(s)} onChange={(e) => setForm({ ...form, scopes: e.target.checked ? [...form.scopes, s] : form.scopes.filter((x) => x !== s) })} />)}
            </fieldset>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'key'}>Generate</Button></div>
          </form>
        )}
      </Modal>
      <Modal open={Boolean(secret)} onClose={() => setSecret(null)} title="Copy your key now" size="sm">
        <div className="space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">This is the only time the full key is shown. Store it in the device's secure settings.</p>
          <code className="block break-all rounded-md bg-muted p-md font-body text-body-sm">{secret}</code>
          <div className="flex justify-end gap-sm">
            <Button variant="secondary" icon="content_copy" onClick={async () => { await navigator.clipboard?.writeText(secret); toast('Copied.'); }}>Copy</Button>
            <Button onClick={() => setSecret(null)}>Done</Button>
          </div>
        </div>
      </Modal>
    </PortalPage>
  );
}
