import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import ScanBox from '../../components/ops/ScanBox';
import Pill from '../../components/ops/Pill';
import { fetchAll, wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDate } from '../../utils/format';

/** One transfer: its lines and the next step for this warehouse (dispatch when sending, scan and confirm when receiving). */
export function TransferModal({ id, myIds, onClose, onChanged }) {
  const query = useAsync(() => (id ? wh.transfer(id) : Promise.resolve(null)), [id]);
  const { user } = useAuth();
  const [run, busy] = useAction();
  const reload = () => { query.reload(); onChanged?.(); };
  return (
    <Modal open={Boolean(id)} onClose={onClose} title="Stock transfer" size="lg">
      {id && (
        <AsyncState query={query}>
          {(t) => {
            if (!t) return null;
            const sending = myIds.includes(t.from.id);
            const receiving = myIds.includes(t.to.id);
            const ops = can(user, ['warehouse.inbound']);
            return (
              <div className="space-y-lg">
                <div className="flex flex-wrap items-center justify-between gap-md">
                  <div>
                    <p className="font-title text-title-md">{t.reference}</p>
                    <p className="font-body text-body-sm text-logo-slate">{t.from.name} → {t.to.name}{t.reason ? ` · ${t.reason}` : ''}</p>
                    {t.decisionNote && <p className="font-body text-body-sm text-logo-slate">Administrator: {t.decisionNote}</p>}
                  </div>
                  <Pill code={t.status} />
                </div>
                <ul className="divide-y divide-border">
                  {t.items.map((i) => (
                    <li key={i.id} className="py-sm flex flex-wrap justify-between gap-md font-body text-body-sm">
                      <span>{i.name}{i.option ? ` · ${i.option}` : ''}<span className="block font-label text-label text-logo-slate">{i.sku}</span></span>
                      <span className="tabular-nums">Asked {i.quantity} · sent {i.dispatched} · received {i.received}{i.damaged ? ` · damaged ${i.damaged}` : ''}{i.inTransit ? ` · on the way ${i.inTransit}` : ''}</span>
                    </li>
                  ))}
                </ul>
                {t.status === 'REQUESTED' && <p className="font-body text-body-sm text-logo-slate">Waiting for an administrator to approve this request. Nothing moves until then.</p>}
                {t.status === 'REQUESTED' && sending && can(user, ['warehouse.manage']) && (
                  <Button variant="secondary" icon="cancel" loading={busy === 'cancel'} onClick={async () => { if (await run('cancel', () => wh.transferAction(id, 'cancel'), 'Request cancelled.')) reload(); }}>Cancel request</Button>
                )}
                {t.status === 'APPROVED' && sending && ops && (
                  <Button icon="local_shipping" size="lg" loading={busy === 'dispatch'} onClick={async () => { if (await run('dispatch', () => wh.transferAction(id, 'dispatch'), 'Dispatched. The stock is now in transit.')) reload(); }}>Dispatch the stock</Button>
                )}
                {t.status === 'IN_TRANSIT' && receiving && ops && (
                  <div className="space-y-md">
                    <ScanBox label="Scan each product you receive" onScan={async (code) => { await wh.transferAction(id, 'scan', { code, quantity: 1 }); reload(); return 'Counted.'; }} />
                    <Button icon="check" loading={busy === 'done'} onClick={async () => { if (await run('done', () => wh.transferAction(id, 'complete'), 'Transfer received.')) reload(); }}>Confirm what arrived</Button>
                  </div>
                )}
              </div>
            );
          }}
        </AsyncState>
      )}
    </Modal>
  );
}

/** Ask another warehouse for stock. */
function RequestModal({ open, onClose, me, onDone }) {
  const stock = useAsync(() => (open ? fetchAll(wh.stock) : Promise.resolve(null)), [open]);
  const [form, setForm] = useState({ from: '', to: '', reason: '', line: '', qty: '' });
  const [items, setItems] = useState([]);
  const [err, setErr] = useState({});
  const [run, busy] = useAction();
  const mine = me.warehouses;
  const from = form.from || mine[0]?.id || '';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const lines = stock.data?.items.filter((r) => r.warehouseId === from) ?? [];
  const add = () => {
    const l = lines.find((r) => `${r.item.productId}|${r.item.variantId ?? ''}` === form.line);
    const q = Number(form.qty);
    if (!l || !Number.isInteger(q) || q < 1) return setErr({ line: 'Choose a product and a quantity of 1 or more.' });
    setErr({});
    setItems((x) => [...x.filter((i) => !(i.productId === l.item.productId && i.variantId === l.item.variantId)), { productId: l.item.productId, variantId: l.item.variantId, name: l.item.name + (l.item.option ? ` · ${l.item.option}` : ''), quantity: q }]);
    setForm((f) => ({ ...f, line: '', qty: '' }));
  };
  const submit = async () => {
    const e = {};
    if (!form.to) e.to = 'Choose the warehouse that receives the stock.';
    if (!items.length) e.line = 'Add at least one product.';
    setErr(e);
    if (Object.keys(e).length) return;
    const res = await run('go', () => wh.transferRequest({ fromWarehouseId: from, toWarehouseId: form.to, reason: form.reason.trim() || undefined, items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })) }), (t) => `Request ${t.reference} sent for approval.`);
    if (res) { setItems([]); setForm({ from: '', to: '', reason: '', line: '', qty: '' }); onDone(); onClose(); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Request a stock transfer" size="md">
      <div className="space-y-md">
        <Field as="select" label="Send from" value={from} onChange={(e) => { setForm((f) => ({ ...f, from: e.target.value, line: '' })); setItems([]); }}>
          {mine.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
          {me.allWarehouses.filter((w) => !mine.some((m) => m.id === w.id)).map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
        </Field>
        <Field as="select" label="Send to" value={form.to} onChange={set('to')} error={err.to}>
          <option value="">Choose a warehouse</option>
          {me.allWarehouses.filter((w) => w.id !== from).map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
        </Field>
        <div className="grid grid-cols-[1fr_88px_auto] gap-sm items-end">
          <Field as="select" label="Product" value={form.line} onChange={set('line')}>
            <option value="">{stock.loading ? 'Loading…' : 'Choose a product'}</option>
            {lines.map((r) => <option key={`${r.item.productId}|${r.item.variantId ?? ''}`} value={`${r.item.productId}|${r.item.variantId ?? ''}`}>{r.item.name}{r.item.option ? ` · ${r.item.option}` : ''} ({r.available} free)</option>)}
          </Field>
          <Field label="Units" type="number" min="1" inputMode="numeric" value={form.qty} onChange={set('qty')} />
          <Button variant="secondary" onClick={add}>Add</Button>
        </div>
        {err.line && <p className="font-label text-label text-error">{err.line}</p>}
        {items.length > 0 && <ul className="rounded-md bg-muted p-md space-y-xs font-body text-body-sm">{items.map((i) => <li key={i.productId + i.variantId} className="flex justify-between"><span>{i.name}</span><span className="tabular-nums">{i.quantity} <button type="button" className="text-error ml-sm" onClick={() => setItems((x) => x.filter((y) => y !== i))}>Remove</button></span></li>)}</ul>}
        <Field label="Reason (optional)" value={form.reason} onChange={set('reason')} />
        <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy === 'go'} onClick={submit}>Send request</Button></div>
      </div>
    </Modal>
  );
}

/** Stock transfers between warehouses: request, follow the status, dispatch and receive. */
export default function WarehouseTransfersPage() {
  usePageTitle('Stock transfers');
  const { user } = useAuth();
  const me = useAsync(() => wh.me(), []);
  const [status, setStatus] = useState('');
  const { query, setPage } = usePaged(wh.transfers, { status: status || undefined });
  const [open, setOpen] = useState(null);
  const [request, setRequest] = useState(false);
  const myIds = me.data?.warehouses.map((w) => w.id) ?? [];
  return (
    <PortalPage title="Stock transfers" description="Move stock between warehouses. An administrator approves each request before anything moves."
      actions={can(user, ['warehouse.manage']) && me.data && <Button icon="add" onClick={() => setRequest(true)}>Request a transfer</Button>}>
      <Field as="select" label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-64">
        <option value="">All</option>
        {['REQUESTED', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'RECEIVED_WITH_DIFFERENCES', 'REJECTED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</option>)}
      </Field>
      <ServerTable query={query} onPage={setPage} empty="No transfers yet" onRowClick={(r) => setOpen(r.id)}
        columns={[
          { key: 'reference', header: 'Transfer', render: (r) => <span className="font-medium text-primary">{r.reference}</span> },
          { key: 'route', header: 'From → to', render: (r) => `${r.from.code} → ${r.to.code}` },
          { key: 'units', header: 'Units', align: 'right', render: (r) => r.items.reduce((n, i) => n + i.quantity, 0) },
          { key: 'requestedAt', header: 'Requested', render: (r) => formatDate(r.requestedAt) },
          { key: 'status', header: 'Status', render: (r) => <Pill code={r.status} /> },
        ]} />
      <TransferModal id={open} myIds={myIds} onClose={() => setOpen(null)} onChanged={query.reload} />
      {me.data && <RequestModal open={request} onClose={() => setRequest(false)} me={me.data} onDone={query.reload} />}
    </PortalPage>
  );
}
