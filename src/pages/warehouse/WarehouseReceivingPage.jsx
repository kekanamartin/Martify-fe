import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Switch from '../../components/ui/Switch';
import Modal from '../../components/ui/Modal';
import ScanBox from '../../components/ops/ScanBox';
import Section from '../../components/ops/Section';
import Pill from '../../components/ops/Pill';
import { wh } from '../../services/logisticsApi';
import { cx, formatDateTime } from '../../utils/format';

/** Receiving a vendor's inbound shipment: scan each product, count good and damaged units, then confirm. */
export default function WarehouseReceivingPage() {
  usePageTitle('Receive shipment');
  const [params] = useSearchParams();
  const id = params.get('id');
  const query = useAsync(() => (id ? wh.inboundOne(id) : Promise.resolve(null)), [id]);
  const [damaged, setDamaged] = useState(false);
  const [qty, setQty] = useState(1);
  const [bin, setBin] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState('');
  const [run, busy] = useAction();
  if (!id) return <Navigate to="/warehouse/incoming" replace />;

  const onScan = async (code) => {
    const r = await wh.inboundScan(id, { code, quantity: Number(qty) || 1, condition: damaged ? 'DAMAGED' : 'GOOD', ...(bin.trim() ? { locationCode: bin.trim() } : {}) });
    const line = query.data?.items.find((i) => i.id === r.itemId);
    query.reload();
    return `${line ? `${line.name}${line.option ? ` · ${line.option}` : ''}: ` : ''}${r.received} good, ${r.damaged} damaged of ${r.expected}${r.extra ? ` (${r.extra} more than expected)` : ''}.`;
  };

  return (
    <PortalPage title="Receive shipment" crumbs={[{ label: 'Inbound shipments', to: '/warehouse/incoming' }, { label: 'Receive' }]}>
      <AsyncState query={query}>
        {(s) => {
          if (!s) return null;
          const open = ['SUBMITTED', 'RECEIVING'].includes(s.status);
          const diffs = s.items.filter((i) => i.short > 0 || i.extra > 0 || i.damaged > 0);
          return (
            <>
              <Section>
                <div className="flex flex-wrap items-center justify-between gap-md">
                  <div>
                    <p className="font-title text-title-md text-on-surface">{s.reference}</p>
                    <p className="font-body text-body-sm text-logo-slate">{s.vendor.name} · to {s.warehouse.name}{s.carrier ? ` · ${s.carrier}` : ''}</p>
                    {s.notes && <p className="font-body text-body-sm text-logo-slate">Vendor note: {s.notes}</p>}
                  </div>
                  <Pill code={s.status} />
                </div>
                {s.status === 'SUBMITTED' && (
                  <Button icon="play_arrow" loading={busy === 'start'} onClick={async () => { if (await run('start', () => wh.inboundStart(id), 'Receiving started.')) query.reload(); }}>Start receiving</Button>
                )}
              </Section>

              {s.status === 'RECEIVING' && (
                <Section title="Scan products">
                  <div className={cx('rounded-md p-md space-y-md', damaged ? 'bg-[#FDECEC]' : 'bg-muted')}>
                    <Switch checked={damaged} onChange={setDamaged} label="Damaged" description="Units scanned while this is on go to the damaged bucket, not the shelf." />
                    <div className="grid grid-cols-2 gap-md">
                      <Field label="Units per scan" type="number" min="1" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
                      <Field label="Bin (optional)" value={bin} onChange={(e) => setBin(e.target.value.toUpperCase())} placeholder="e.g. A-01-01" />
                    </div>
                  </div>
                  <ScanBox label="Scan barcode or type the Martify code" onScan={onScan} />
                </Section>
              )}

              <Section title="Lines" actions={open && s.status === 'RECEIVING' ? <Button icon="check" onClick={() => setConfirm(true)}>Finish receiving</Button> : null}>
                <ul className="divide-y divide-border">
                  {s.items.map((i) => (
                    <li key={i.id} className="py-md flex flex-wrap items-center justify-between gap-md">
                      <div className="min-w-0">
                        <p className="font-body text-body-medium text-on-surface">{i.name}{i.option ? ` · ${i.option}` : ''}</p>
                        <p className="font-label text-label text-logo-slate">{i.sku} · {i.martifyCode ?? 'no Martify code yet'}</p>
                      </div>
                      <div className="flex items-center gap-lg font-body text-body-sm tabular-nums">
                        <span>Expected <b>{i.expected}</b></span>
                        <span className="text-success">Good <b>{i.received}</b></span>
                        <span className={i.damaged ? 'text-error' : ''}>Damaged <b>{i.damaged}</b></span>
                        {!s.completedAt && i.received + i.damaged === 0
                          ? <span className="text-logo-slate">Not received yet</span>
                          : <span className={i.short ? 'text-error' : ''}>Short <b>{i.short}</b></span>}
                        <Button size="sm" variant="secondary" icon="print" onClick={() => run(`l${i.id}`, () => wh.labels({ productId: i.productId, variantId: i.variantId, copies: Math.max(1, i.expected) }), 'Labels downloaded.')} loading={busy === `l${i.id}`}>Labels</Button>
                      </div>
                    </li>
                  ))}
                </ul>
                {s.completedAt && <p className="font-label text-label text-logo-slate">Finished {formatDateTime(s.completedAt)}{s.receivingNote ? ` · ${s.receivingNote}` : ''}</p>}
              </Section>

              <Modal open={confirm} onClose={() => setConfirm(false)} title="Finish receiving?" size="sm">
                <div className="space-y-md">
                  {diffs.length ? (
                    <div className="rounded-md bg-[#FDECEC] p-md font-body text-body-sm text-error space-y-xs">
                      <p className="font-medium">These lines do not match what the vendor announced:</p>
                      {diffs.map((i) => <p key={i.id}>{i.name}: expected {i.expected}, good {i.received}, damaged {i.damaged}, short {i.short}{i.extra ? `, extra ${i.extra}` : ''}</p>)}
                    </div>
                  ) : <p className="font-body text-body-sm text-success">Everything matches the shipment.</p>}
                  <Field as="textarea" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                  <div className="flex justify-end gap-sm">
                    <Button variant="ghost" onClick={() => setConfirm(false)}>Not yet</Button>
                    <Button loading={busy === 'done'} onClick={async () => { if (await run('done', () => wh.inboundComplete(id, note.trim() ? { note: note.trim() } : {}), 'Receipt confirmed. The vendor has been told.')) { setConfirm(false); query.reload(); } }}>Confirm receipt</Button>
                  </div>
                </div>
              </Modal>
            </>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
