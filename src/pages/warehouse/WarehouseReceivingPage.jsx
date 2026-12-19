import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import ScanBox from '../../components/ops/ScanBox';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Switch from '../../components/ui/Switch';
import Skeleton from '../../components/ui/Skeleton';
import Modal from '../../components/ui/Modal';
import { completeReceiving, getAsns, getBins, scanReceive, setReceivedCount } from '../../services/opsApi';
import { cx } from '../../utils/format';

const NumberCell = ({ value, onCommit, label }) => (
  <input type="number" min="0" inputMode="numeric" aria-label={label} defaultValue={value} key={value}
    onBlur={(e) => Number(e.target.value) !== value && onCommit(Number(e.target.value))}
    className="w-20 h-11 rounded-md border border-border px-sm text-right tabular-nums" />
);

/**
 * Receiving & putaway (Stitch "Stock Receiving & Putaway Scan"): scan each unit against the
 * vendor's delivery, record damage and shortages, choose shelf locations, then close it.
 */
export default function WarehouseReceivingPage() {
  usePageTitle('Receiving');
  const [params, setParams] = useSearchParams();
  const { data, reload } = useAsync(() => Promise.all([getAsns(), getBins()]), []);
  const [asns, bins] = data ?? [];
  const open = asns?.filter((a) => !a.status.startsWith('Received')) ?? [];
  const asn = asns?.find((a) => a.id === params.get('asn')) ?? open.find((a) => a.status !== 'Booked') ?? open[0];
  const [damaged, setDamaged] = useState(false);
  const [binsChosen, setBinsChosen] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [run, busy] = useAction();

  const binOf = (productId) => bins.find((b) => b.productId === productId)?.bin;
  const totals = asn && asn.lines.reduce((t, l) => ({ expected: t.expected + l.expected, received: t.received + l.received, damaged: t.damaged + l.damaged }), { expected: 0, received: 0, damaged: 0 });
  const short = totals ? Math.max(0, totals.expected - totals.received - totals.damaged) : 0;

  const onScan = async (code) => {
    const { line } = await scanReceive(asn.id, code, 1, damaged);
    reload();
    return `${line.name}: ${line.received} good${line.damaged ? `, ${line.damaged} damaged` : ''} of ${line.expected}.`;
  };
  const finish = async () => {
    const res = await run('done', () => completeReceiving(asn.id, binsChosen), (a) => (a.status === 'Received' ? 'Stock received and on the shelves.' : `Received with issues: ${a.shortUnits} short. The vendor is notified.`));
    setConfirm(false);
    if (res) { setBinsChosen({}); reload(); }
  };

  return (
    <PortalPage title="Receiving" description="Scan every unit. Turn on “Damaged” before scanning a damaged unit so it goes to quarantine, not the shelf.">
      {!data ? <Skeleton className="h-96" /> : !asn ? <p className="font-body text-body text-logo-slate">No deliveries are waiting to be received.</p> : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-end gap-md">
            <Field as="select" label="Delivery" value={asn.id} onChange={(e) => setParams({ asn: e.target.value })} className="sm:w-96">
              {asns.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.vendor} · {a.status}</option>)}
            </Field>
            <StatusBadge status={asn.status} />
          </div>

          {asn.status.startsWith('Received') ? (
            <p className="font-body text-body-sm text-logo-slate">This delivery is closed{asn.shortUnits ? ` with ${asn.shortUnits} units short` : ''}.</p>
          ) : (
            <section className={cx('rounded-md border p-lg space-y-md', damaged ? 'border-error bg-[#FDECEC]/40' : 'border-border bg-surface')}>
              <Switch checked={damaged} onChange={setDamaged} label="Damaged" description="Units scanned while this is on are recorded as damaged." />
              <ScanBox label="Scan product barcode" onScan={onScan} samples={asn.lines.map((l) => l.barcode)} />
            </section>
          )}

          <div className="bg-surface border border-border rounded-md overflow-x-auto">
            <table className="w-full min-w-[720px] text-left font-body text-body-sm">
              <thead className="bg-muted/50 font-label text-label text-logo-slate">
                <tr>{['Product', 'Expected', 'Good', 'Damaged', 'Short', 'Shelf'].map((h) => <th key={h} scope="col" className="px-lg py-md font-normal">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {asn.lines.map((l) => {
                  const lineShort = Math.max(0, l.expected - l.received - l.damaged);
                  const closed = asn.status.startsWith('Received');
                  const commit = async (patch) => { if (await run(l.productId, () => setReceivedCount(asn.id, l.productId, { received: l.received, damaged: l.damaged, ...patch }))) reload(); };
                  return (
                    <tr key={l.productId}>
                      <td className="px-lg py-sm"><p className="text-on-surface">{l.name}</p><p className="font-label text-label text-logo-slate tabular-nums">{l.sku} · {l.barcode}</p></td>
                      <td className="px-lg py-sm tabular-nums">{l.expected}</td>
                      <td className="px-lg py-sm">{closed ? <span className="tabular-nums">{l.received}</span> : <NumberCell value={l.received} label={`Good units of ${l.name}`} onCommit={(v) => commit({ received: v })} />}</td>
                      <td className="px-lg py-sm">{closed ? <span className="tabular-nums">{l.damaged}</span> : <NumberCell value={l.damaged} label={`Damaged units of ${l.name}`} onCommit={(v) => commit({ damaged: v })} />}</td>
                      <td className={cx('px-lg py-sm tabular-nums', lineShort && 'text-error')}>{lineShort}</td>
                      <td className="px-lg py-sm">
                        {binOf(l.productId) || closed ? <span className="tabular-nums">{binOf(l.productId) ?? '—'}</span>
                          : <input aria-label={`Shelf for ${l.name}`} placeholder="B-04-03" value={binsChosen[l.productId] ?? ''} onChange={(e) => setBinsChosen({ ...binsChosen, [l.productId]: e.target.value.toUpperCase() })} className="w-28 h-11 rounded-md border border-border px-sm uppercase" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!asn.status.startsWith('Received') && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <p className="font-body text-body-sm tabular-nums">{totals.received} good · {totals.damaged} damaged · <span className={short ? 'text-error' : ''}>{short} short</span> of {totals.expected}</p>
              <Button size="lg" icon="task_alt" onClick={() => setConfirm(true)} disabled={totals.received + totals.damaged === 0}>Finish receiving</Button>
            </div>
          )}
        </>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Close this delivery?" size="sm">
        {asn && totals && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm">{totals.received} good units go on the shelves and become available to sell.{totals.damaged ? ` ${totals.damaged} damaged units go to quarantine.` : ''}{short ? ` ${short} units are recorded as short and the vendor is told.` : ''} You can't scan more after this.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setConfirm(false)}>Keep scanning</Button><Button loading={busy === 'done'} onClick={finish}>Close delivery</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
