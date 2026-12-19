import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { disposeQuarantine, getQuarantine } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

const OPTIONS = [
  ['Restocked', 'Back on the shelf', 'Grade A or B only. The unit becomes available to sell again.'],
  ['Vendor claim', 'Vendor claim', 'Faulty goods: the vendor covers the refund and collects the unit.'],
  ['Returned to vendor', 'Return to vendor', 'The vendor collects the unit; nothing is claimed.'],
  ['Written off', 'Write off', 'Damaged beyond sale. Recorded for the finance team.'],
];

/** Returns & damaged stock (Stitch "Returns & Damaged Stock Quarantine"): each quarantined unit gets one decision. */
export default function WarehouseReturnsPage() {
  usePageTitle('Returns & Damaged Stock');
  const { data, reload } = useAsync(() => getQuarantine(), []);
  const [run, busy] = useAction();
  const [item, setItem] = useState(null);
  const columns = [
    { key: 'id', header: 'Item', render: (q) => <div><p className="text-on-surface tabular-nums">{q.id}</p><p className="font-label text-label text-logo-slate">{q.returnId ?? 'Found in warehouse'}</p></div> },
    { key: 'name', header: 'Product', render: (q) => <div><p>{q.name}</p><p className="font-label text-label text-logo-slate">{q.sku}</p></div> },
    { key: 'grade', header: 'Grade', render: (q) => <Badge tone={/^[AB]/.test(q.grade) ? 'success' : 'danger'} size="sm">{q.grade}</Badge> },
    { key: 'note', header: 'Notes', render: (q) => <span className="text-logo-slate">{q.note}</span> },
    { key: 'receivedAt', header: 'In since', render: (q) => <span className="tabular-nums">{formatDateTime(q.receivedAt)}</span> },
    { key: 'disposition', header: 'Decision', render: (q) => (q.disposition ? <StatusBadge status={q.disposition} size="sm" /> : <Button size="sm" onClick={(e) => { e.stopPropagation(); setItem(q); }}>Decide</Button>) },
  ];
  return (
    <PortalPage title="Returns & damaged stock" description="Returned items arrive here after DC inspection. Damaged stock from receiving or counts lands here too.">
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={900} onRowClick={(q) => !q.disposition && setItem(q)} searchText={(q) => `${q.id} ${q.name} ${q.returnId ?? ''}`} searchPlaceholder="Item, return or product"
        filters={[{ value: 'open', label: 'Waiting', test: (q) => !q.disposition }, { value: 'done', label: 'Decided', test: (q) => q.disposition }, { value: 'all', label: 'All' }]} />
      <Modal open={Boolean(item)} onClose={() => setItem(null)} title={item ? `${item.id} · ${item.name}` : ''} size="md">
        {item && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">Grade {item.grade}. {item.note}</p>
            <ul className="space-y-sm">
              {OPTIONS.map(([value, label, help]) => {
                const blocked = value === 'Restocked' && !/^[AB]/.test(item.grade);
                return (
                  <li key={value}>
                    <button type="button" disabled={blocked || Boolean(busy)} onClick={async () => { if (await run(value, () => disposeQuarantine(item.id, value), `${item.id}: ${label.toLowerCase()}.`)) { setItem(null); reload(); } }}
                      className="w-full text-left rounded-md border border-border p-md min-h-[56px] hover:border-primary hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:border-border">
                      <span className="block font-body text-body-medium">{label}</span><span className="block font-body text-body-sm text-logo-slate">{help}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
