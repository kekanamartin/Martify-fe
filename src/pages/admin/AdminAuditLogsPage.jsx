import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { getAuditLogs } from '../../services/adminLive';
import { downloadCsv } from '../../utils/csv';
import { formatDateTime } from '../../utils/format';

const maskIp = (ip) => (ip ? ip.replace(/(\d+)\.(\d+)$/, 'x.x').replace(/:[0-9a-f]+:[0-9a-f]+$/i, ':x:x') : '—');
const show = (v) => (v == null ? '—' : JSON.stringify(v, null, 2));

/** Audit logs (Stitch "Security & Audit Logs"): who did what and when, with the values before and after. */
export default function AdminAuditLogsPage() {
  usePageTitle('Audit Logs');
  const { data, loading } = useAsync(() => getAuditLogs({ pageSize: 200 }), []);
  const [open, setOpen] = useState(null);
  const rows = data?.items ?? [];
  const columns = [
    { key: 'createdAt', header: 'Time', render: (l) => <span className="tabular-nums whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    { key: 'actorEmail', header: 'Who', render: (l) => <div><p className="text-on-surface">{l.actorEmail}</p><p className="font-label text-label text-logo-slate">{l.actorRoles.join(', ')}</p></div> },
    { key: 'action', header: 'Action' },
    { key: 'target', header: 'Target', sort: (l) => l.entityType, render: (l) => <span className="text-logo-slate">{l.entityType}{l.entityId ? ` · ${l.entityId.slice(0, 18)}` : ''}</span> },
    { key: 'ip', header: 'IP address', render: (l) => <span className="tabular-nums text-logo-slate">{maskIp(l.ip)}</span> },
  ];
  return (
    <PortalPage
      title="Audit logs"
      description="Every administrative action, with the values before and after. Entries cannot be edited or deleted."
      actions={<Button variant="secondary" icon="download" disabled={!rows.length} onClick={() => downloadCsv('martify-audit-log.csv', [['ID', 'Time', 'Actor', 'Roles', 'Action', 'Entity', 'Entity ID', 'Before', 'After', 'IP'], ...rows.map((l) => [l.id, l.createdAt, l.actorEmail, l.actorRoles.join(' '), l.action, l.entityType, l.entityId ?? '', JSON.stringify(l.before ?? ''), JSON.stringify(l.after ?? ''), maskIp(l.ip)])])}>Export CSV</Button>}
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        pageSize={20}
        minWidth={820}
        onRowClick={setOpen}
        searchText={(l) => `${l.actorEmail} ${l.action} ${l.entityType} ${l.entityId ?? ''}`}
        searchPlaceholder="Person, action or target"
        filters={[
          { value: 'all', label: 'All' },
          { value: 'settings', label: 'Settings', test: (l) => /^setting/.test(l.action) },
          { value: 'access', label: 'Staff & access', test: (l) => /^(staff|role|customer)/.test(l.action) },
          { value: 'catalogue', label: 'Vendors & catalogue', test: (l) => /^(vendor|product|category|brand)/.test(l.action) },
        ]}
      />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.action ?? ''} size="lg">
        {open && (
          <div className="space-y-md font-body text-body-sm">
            <p>{formatDateTime(open.createdAt)} · {open.actorEmail} ({open.actorRoles.join(', ')}) · {open.entityType} {open.entityId}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              <div><p className="font-label text-label text-logo-slate mb-xs">Before</p><pre className="rounded-md bg-muted p-md overflow-auto max-h-80 text-[12px]">{show(open.before)}</pre></div>
              <div><p className="font-label text-label text-logo-slate mb-xs">After</p><pre className="rounded-md bg-muted p-md overflow-auto max-h-80 text-[12px]">{show(open.after)}</pre></div>
            </div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
