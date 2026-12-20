import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate } from '../../utils/format';
import { label } from '../../components/ops/status';

/** Returns on their way to this warehouse. The receiver counts each item and decides: back on the shelf or damaged. */
export default function WarehouseReturnsPage() {
  usePageTitle('Returns');
  const { user } = useAuth();
  const [tab, setTab] = useState('IN_TRANSIT');
  const [open, setOpen] = useState(null);
  const [lines, setLines] = useState({});
  const [run, busy] = useAction();
  const [err, setErr] = useState('');
  const query = useAsync(() => wh.returns({ status: tab }), [tab]);
  const start = (r) => { setOpen(r); setErr(''); setLines(Object.fromEntries(r.items.map((i) => [i.id, { qty: i.received || i.quantity, outcome: i.outcome ?? 'RESTOCK', note: '' }]))); };
  const set = (id, patch) => setLines((l) => ({ ...l, [id]: { ...l[id], ...patch } }));
  const confirm = async () => {
    setErr('');
    const items = open.items.map((i) => ({ itemId: i.id, receivedQty: Number(lines[i.id].qty), outcome: lines[i.id].outcome, ...(lines[i.id].note ? { note: lines[i.id].note } : {}) }));
    if (items.some((i) => !Number.isInteger(i.receivedQty) || i.receivedQty < 0)) { setErr('Enter a whole number for every item.'); return; }
    const ok = await run('recv', () => wh.receiveReturn(open.id, { items }), 'Return received. The stock was updated; no refund is paid yet.');
    if (ok) { setOpen(null); query.reload(); }
  };
  const canReceive = can(user, ['warehouse.inbound']);
  return (
    <PortalPage title="Returns" description="Customer returns coming back to this warehouse.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'IN_TRANSIT', label: 'On the way' }, { value: 'RECEIVED', label: 'Received' }]} />
      <OpsList query={query} onRowClick={start} empty={tab === 'IN_TRANSIT' ? 'No returns on the way' : 'No returns received yet'} emptyText="Returns appear here once the customer hands them in or the courier collects them." emptyIcon="assignment_return"
        columns={[
          { key: 'reference', header: 'Return', render: (r) => <span><span className="font-medium text-primary">{r.reference}</span><span className="block font-label text-label text-logo-slate">{r.orderNumber}</span></span> },
          { key: 'reason', header: 'Reason', render: (r) => label(r.reason) },
          { key: 'items', header: 'Items', align: 'right', render: (r) => r.items.reduce((n, i) => n + i.quantity, 0) },
          { key: 'at', header: 'On the way since', render: (r) => formatDate(r.inTransitAt ?? r.requestedAt) },
          { key: 'status', header: 'Status', render: (r) => <Pill code={r.status} /> },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `Return ${open.reference}` : 'Return'} size="lg">
        {open && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm text-logo-slate">Parcel {open.trackingNumber} · {label(open.reason)}{open.details ? ` · “${open.details}”` : ''}</p>
            <ul className="space-y-md">
              {open.items.map((i) => (
                <li key={i.id} className="border border-border rounded-md p-md space-y-sm">
                  <p className="font-body text-body-sm"><span className="font-medium">{i.name}</span> <span className="text-logo-slate">· {i.sku} · expected {i.quantity}</span></p>
                  {open.status === 'IN_TRANSIT' && canReceive ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                      <Field label="Units received" type="number" min="0" inputMode="numeric" value={lines[i.id]?.qty ?? ''} onChange={(e) => set(i.id, { qty: e.target.value })} />
                      <Field as="select" label="Condition" value={lines[i.id]?.outcome} onChange={(e) => set(i.id, { outcome: e.target.value })}>
                        <option value="RESTOCK">Good: put back on the shelf</option>
                        <option value="DAMAGED">Damaged: keep apart</option>
                      </Field>
                      <Field label="Note (optional)" value={lines[i.id]?.note ?? ''} onChange={(e) => set(i.id, { note: e.target.value })} />
                    </div>
                  ) : (
                    <p className="font-body text-body-sm text-logo-slate">Received {i.received} · {i.outcome ? (i.outcome === 'RESTOCK' ? 'back on the shelf' : 'damaged') : 'no decision yet'}{i.outcomeNote ? ` · ${i.outcomeNote}` : ''}</p>
                  )}
                </li>
              ))}
            </ul>
            {err && <p role="alert" className="font-body text-body-sm text-error">{err}</p>}
            {open.status === 'IN_TRANSIT' && canReceive && <Button size="lg" icon="inventory" loading={busy === 'recv'} onClick={confirm}>Confirm what arrived</Button>}
            <p className="font-body text-body-sm text-logo-slate">Money is not refunded here. The refund is processed after we receive and check the item.</p>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
