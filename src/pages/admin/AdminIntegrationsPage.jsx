import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { integrationsApi } from '../../services/financeApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { can } from '../../app/access';

const STATUS = { RECEIVED: 'Received', PROCESSED: 'Processed', IGNORED: 'Ignored', REJECTED: 'Refused', FAILED: 'Failed' };
const PROVIDER = { PAYFAST: 'PayFast', SHIPDAY: 'Shipday' };

function Connections() {
  const query = useAsync(() => integrationsApi.status(), []);
  return (
    <AsyncState query={query}>
      {(d) => (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {d.integrations.map((i) => (
            <li key={i.id} className="bg-surface border border-border rounded-md p-lg space-y-sm">
              <div className="flex items-start justify-between gap-sm">
                <div><h2 className="font-title text-title-md text-on-surface">{i.name}</h2><p className="font-body text-body-sm text-logo-slate">{i.purpose}</p></div>
                <StatusBadge status={i.status} size="sm" />
              </div>
              <p className="font-label text-label text-logo-slate">Mode: {i.environment}{i.lastEvent ? ` · last event ${i.lastEvent}` : ''}{i.problems7d ? ` · ${i.problems7d} problem(s) in 7 days` : ''}</p>
              {i.webhook && <p className="font-label text-label break-all"><span className="text-logo-slate">Notification address </span><code>{i.webhook}</code></p>}
              {i.keys.length > 0 && (
                <dl className="font-label text-label grid grid-cols-[auto_1fr] gap-x-md gap-y-xs">
                  {i.keys.map((k) => (<div key={k.label} className="contents"><dt className="text-logo-slate">{k.label}</dt><dd><code>{k.value || 'Not set'}</code></dd></div>))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      )}
    </AsyncState>
  );
}

function Events({ canManage }) {
  const [f, setF] = useState({ provider: '', status: '', from: '', to: '', q: '' });
  const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
  const query = useAsync(() => integrationsApi.events(params), [f.provider, f.status, f.from, f.to, f.q]);
  const [run, busy] = useAction();
  const [open, setOpen] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const retry = async (e) => { if (await run(e.id, () => integrationsApi.retry(e.id), (r) => `Tried again: ${r.status === 'FAILED' ? 'it failed again' : STATUS[r.status].toLowerCase()}.`)) query.reload(); };
  return (
    <div className="space-y-md">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-md">
        <Field as="select" label="Service" value={f.provider} onChange={set('provider')}><option value="">All</option><option value="PAYFAST">PayFast</option><option value="SHIPDAY">Shipday</option></Field>
        <Field as="select" label="Result" value={f.status} onChange={set('status')}><option value="">All</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Field>
        <Field label="From" type="date" value={f.from} onChange={set('from')} />
        <Field label="To" type="date" value={f.to} onChange={set('to')} />
        <Field label="Search" placeholder="Reference or word" value={f.q} onChange={set('q')} />
      </div>
      <AsyncState query={query}>
        {(d) => d.events.length === 0 ? <EmptyState icon="webhook" title="No events found" description="Notifications from PayFast and Shipday appear here as they arrive." /> : (
          <ul className="divide-y divide-border border border-border rounded-md bg-surface">
            {d.events.map((e) => (
              <li key={e.key} className="px-lg py-md space-y-xs">
                <div className="flex flex-wrap items-center gap-sm">
                  <Badge tone="outline" size="sm">{PROVIDER[e.provider] ?? e.provider}</Badge>
                  <span className="font-body text-body-md text-on-surface">{e.event}</span>
                  <StatusBadge status={STATUS[e.status] ?? e.status} size="sm" />
                  <span className="font-label text-label text-logo-slate ml-auto">{e.at}</span>
                </div>
                <p className="font-label text-label text-logo-slate">{e.reference ? `Reference ${e.reference}` : 'No reference'}{e.detail ? ` · ${e.detail}` : ''}{e.attempts > 1 ? ` · tried ${e.attempts} times` : ''}</p>
                <div className="flex gap-sm">
                  {e.payload && <Button size="sm" variant="ghost" onClick={() => setOpen(open === e.key ? null : e.key)}>{open === e.key ? 'Hide message' : 'Show message'}</Button>}
                  {canManage && e.retryable && <Button size="sm" variant="secondary" loading={busy === e.id} onClick={() => retry(e)}>Try again</Button>}
                </div>
                {open === e.key && <pre className="overflow-x-auto rounded-md bg-muted p-md font-label text-label">{JSON.stringify(e.payload, null, 2)}</pre>}
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
      <p className="font-label text-label text-logo-slate">Secrets in saved messages are hidden. A failed PayFast notification cannot be replayed from here: PayFast sends it again by itself, and money only moves from a notification PayFast has signed.</p>
    </div>
  );
}

function Clients({ canManage }) {
  const { toast } = useToast();
  const query = useAsync(() => integrationsApi.clients(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [secret, setSecret] = useState(null);
  const create = async (e) => {
    e.preventDefault();
    const res = await run('key', () => integrationsApi.createClient(form));
    if (res?.key) { setForm(null); setSecret(res.key); query.reload(); }
  };
  return (
    <div className="space-y-md">
      {canManage && <div className="flex justify-end"><Button icon="key" onClick={() => setForm({ name: '', scopes: [] })}>Generate API key</Button></div>}
      <AsyncState query={query}>
        {(d) => (
          <>
            {d.clients.length === 0 ? <EmptyState icon="key" title="No API keys yet" description="Keys let your own devices and systems talk to Martify." /> : (
              <ul className="divide-y divide-border border border-border rounded-md bg-surface">
                {d.clients.map((k) => (
                  <li key={k.id} className="flex flex-col sm:flex-row sm:items-center gap-sm px-lg py-md">
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-body-md text-on-surface">{k.name}</p>
                      <p className="font-label text-label text-logo-slate"><code>{k.prefix}_••••</code> · created {k.createdAt} · {k.lastUsedAt ? `used ${k.lastUsedAt}` : 'never used'}</p>
                      <div className="flex flex-wrap gap-xs mt-xs">{k.scopes.map((s) => <Badge key={s} tone="outline" size="sm">{s}</Badge>)}</div>
                    </div>
                    {k.status === 'Active'
                      ? canManage && <Button size="sm" variant="danger" loading={busy === k.id} onClick={async () => { if (await run(k.id, () => integrationsApi.revokeClient(k.id), 'Key revoked. Anything using it stops working.')) query.reload(); }}>Revoke</Button>
                      : <StatusBadge status="Revoked" size="sm" />}
                  </li>
                ))}
              </ul>
            )}
            <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Generate an API key" size="sm">
              {form && (
                <form onSubmit={create} noValidate className="space-y-lg">
                  <Field label="What will use this key?" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
                  <fieldset className="space-y-xs"><legend className="font-label text-label text-logo-slate mb-xs">Permissions</legend>
                    {d.scopes.map((s) => <Checkbox key={s} label={s} checked={form.scopes.includes(s)} onChange={(e) => setForm({ ...form, scopes: e.target.checked ? [...form.scopes, s] : form.scopes.filter((x) => x !== s) })} />)}
                  </fieldset>
                  <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'key'} disabled={form.name.trim().length < 3 || form.scopes.length === 0}>Generate</Button></div>
                </form>
              )}
            </Modal>
          </>
        )}
      </AsyncState>
      <Modal open={Boolean(secret)} onClose={() => setSecret(null)} title="Copy your key now" size="sm">
        <div className="space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">This is the only time the full key is shown. Martify keeps only a scrambled copy, so a lost key cannot be recovered. Make a new one instead.</p>
          <code className="block break-all rounded-md bg-muted p-md font-body text-body-sm">{secret}</code>
          <div className="flex justify-end gap-sm">
            <Button variant="secondary" icon="content_copy" onClick={async () => { await navigator.clipboard?.writeText(secret); toast('Copied.'); }}>Copy</Button>
            <Button onClick={() => setSecret(null)}>Done</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/** Connections to PayFast and Shipday, webhook events with filters and retry, and API keys for Martify's own systems. */
export default function AdminIntegrationsPage() {
  usePageTitle('API Integrations');
  const { user } = useAuth();
  const canManage = can(user, ['integrations.manage']);
  const [tab, setTab] = useState('connections');
  return (
    <PortalPage title="API integrations" description="Connections to payment, courier and messaging services, what they sent us, and keys for Martify's own systems.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'connections', label: 'Connections' }, { value: 'events', label: 'Webhook events and logs' }, { value: 'keys', label: 'API keys' }]} />
      <div className="mt-lg">
        {tab === 'connections' && <Connections />}
        {tab === 'events' && <Events canManage={canManage} />}
        {tab === 'keys' && <Clients canManage={canManage} />}
      </div>
    </PortalPage>
  );
}
