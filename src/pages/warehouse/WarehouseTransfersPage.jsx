import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { dispatchTransfer, getBins, getTransfers, receiveTransfer, requestTransfer } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

const HERE = 'WH-GP-01';
const DESTINATIONS = ['WH-WC-01 (test)', 'WH-KZN-01 (test)'];

/**
 * Stock transfers between provincial warehouses (planning doc 2.4). A manager requests,
 * an administrator approves, and stock is available at the destination only after receipt.
 */
export default function WarehouseTransfersPage() {
  usePageTitle('Stock Transfers');
  const { data, reload } = useAsync(() => Promise.all([getTransfers(), getBins()]), []);
  const [transfers, bins] = data ?? [];
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [receiving, setReceiving] = useState(null);

  const columns = [
    { key: 'id', header: 'Transfer', render: (t) => <div><p className="text-on-surface tabular-nums">{t.id}</p><p className="font-label text-label text-logo-slate">by {t.requestedBy}</p></div> },
    { key: 'route', header: 'From → to', sort: false, render: (t) => <span>{t.from === HERE ? 'Here' : t.from} → {t.to === HERE ? 'Here' : t.to}</span> },
    { key: 'name', header: 'Product', render: (t) => <div><p>{t.qty} × {t.name}</p><p className="font-label text-label text-logo-slate">{t.sku}</p></div> },
    { key: 'dates', header: 'Dates', sort: false, render: (t) => <div className="font-label text-label text-logo-slate tabular-nums"><p>Requested {formatDateTime(t.requestedAt)}</p>{t.dispatchedAt && <p>Sent {formatDateTime(t.dispatchedAt)}</p>}{t.receivedAt && <p>Received {formatDateTime(t.receivedAt)}{t.receivedQty != null && t.receivedQty !== t.qty ? ` (${t.receivedQty} of ${t.qty})` : ''}</p>}</div> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (t) => (
      t.from === HERE && t.status === 'Approved' ? <Button size="sm" loading={busy === t.id} onClick={async () => { if (await run(t.id, () => dispatchTransfer(t.id), 'Sent. Stock is in transit and not available anywhere until received.')) reload(); }}>Send</Button>
        : t.to === HERE && t.status === 'In transit' ? <Button size="sm" onClick={() => setReceiving({ ...t, count: String(t.qty) })}>Receive</Button> : null
    ) },
  ];

  return (
    <PortalPage title="Stock transfers" description="Only the Gauteng warehouse is live; other provinces are test locations until they open."
      actions={<Button icon="add" disabled={!bins} onClick={() => setForm({ to: DESTINATIONS[0], productId: bins[0].productId, qty: '' })}>Request transfer</Button>}>
      <DataTable columns={columns} rows={transfers ?? []} loading={!data} minWidth={900} searchText={(t) => `${t.id} ${t.name} ${t.sku}`} searchPlaceholder="Transfer or product"
        filters={[{ value: 'open', label: 'Open', test: (t) => !t.status.startsWith('Received') }, { value: 'all', label: 'All' }]} />

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Request a stock transfer" size="sm">
        {form && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('req', () => requestTransfer(form), 'Requested. An administrator must approve it before you send it.')) { setForm(null); reload(); } }}>
            <Field as="select" label="Send to" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })}>{DESTINATIONS.map((d) => <option key={d}>{d}</option>)}</Field>
            <Field as="select" label="Product" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>{bins.map((b) => <option key={b.bin} value={b.productId}>{b.name} ({b.available} available)</option>)}</Field>
            <Field type="number" min="1" inputMode="numeric" label="Units" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'req'}>Request</Button></div>
          </form>
        )}
      </Modal>
      <Modal open={Boolean(receiving)} onClose={() => setReceiving(null)} title={`Receive ${receiving?.id ?? ''}`} size="sm">
        {receiving && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('rcv', () => receiveTransfer(receiving.id, Number(receiving.count)), 'Received. The stock is now available here.')) { setReceiving(null); reload(); } }}>
            <p className="font-body text-body-sm">{receiving.qty} × {receiving.name} were sent from {receiving.from}.</p>
            <Field type="number" min="0" max={receiving.qty} inputMode="numeric" label="Units counted on arrival" value={receiving.count} onChange={(e) => setReceiving({ ...receiving, count: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setReceiving(null)}>Cancel</Button><Button type="submit" loading={busy === 'rcv'}>Confirm receipt</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
