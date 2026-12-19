import { useState } from 'react';
import PropTypes from 'prop-types';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { confirmPick, getBins, getFulfilmentOrders, reportShortPick } from '../../services/opsApi';
import { cx } from '../../utils/format';

/**
 * Picking (Stitch "Wave Picking Queue"): picks are sorted by shelf so the walk is short.
 * The picker scans the shelf, then the item; a wrong scan is refused.
 */
export default function WarehousePickingPage() {
  usePageTitle('Picking');
  const { data, reload } = useAsync(() => Promise.all([getFulfilmentOrders(), getBins()]), []);
  const [orders, bins] = data ?? [];
  const queue = (orders ?? []).filter((o) => o.status === 'Picking').sort((a, b) => a.bin.localeCompare(b.bin));
  const [binScan, setBinScan] = useState(null);
  const [short, setShort] = useState(null);
  const [run, busy] = useAction();
  const current = queue[0];
  const barcodeOf = (o) => bins?.find((b) => b.bin === o.bin)?.barcode;

  const scanBin = async (code) => {
    if (code.toUpperCase() !== current.bin) throw new Error(`Wrong shelf. Go to ${current.bin}.`);
    setBinScan(current.bin);
    return `Shelf ${current.bin} confirmed. Now scan the item.`;
  };
  const scanItem = async (code) => {
    await confirmPick(current.id, binScan, code);
    setBinScan(null);
    reload();
    return `Picked ${current.qty} × ${current.name} into tote ${current.tote}.`;
  };

  return (
    <PortalPage title="Picking" description="Work top to bottom. Scan the shelf label, then each item.">
      {!data ? <Skeleton className="h-96" /> : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-xl items-start">
          {current ? (
            <section className="bg-surface border-2 border-primary rounded-md p-lg sm:p-xl space-y-lg">
              <div className="flex flex-wrap items-start justify-between gap-md">
                <div>
                  <p className="font-label text-label text-logo-slate">Go to shelf</p>
                  <p className="font-display text-hero-display-mobile sm:text-section-display text-primary tabular-nums">{current.bin}</p>
                </div>
                <div className="text-right">
                  <p className="font-label text-label text-logo-slate">Put in tote</p>
                  <p className="font-display text-hero-display-mobile text-on-surface tabular-nums">{current.tote}</p>
                </div>
              </div>
              <div className="rounded-md bg-muted p-md">
                <p className="font-body text-body-medium text-on-surface">{current.qty} × {current.name}</p>
                <p className="font-label text-label text-logo-slate tabular-nums">{current.sku} · order {current.id}</p>
              </div>
              <ol className="flex gap-sm font-label text-label">
                <li className={cx('flex items-center gap-xs', binScan ? 'text-success' : 'text-primary')}><Icon name={binScan ? 'check_circle' : 'radio_button_unchecked'} />1. Shelf</li>
                <li className={cx('flex items-center gap-xs', binScan ? 'text-primary' : 'text-logo-slate')}><Icon name="radio_button_unchecked" />2. Item</li>
              </ol>
              {binScan
                ? <ScanBox key={`item-${current.id}`} label="Scan the item barcode" onScan={scanItem} samples={[barcodeOf(current)]} />
                : <ScanBox key={`bin-${current.id}`} label="Scan the shelf label" onScan={scanBin} samples={[current.bin]} />}
              <Button variant="ghost" icon="report" onClick={() => setShort(current)}>Can't find enough</Button>
            </section>
          ) : (
            <section className="bg-surface border border-border rounded-md p-xl text-center space-y-md">
              <Icon name="task_alt" className="text-success text-[40px]" />
              <p className="font-body text-body">Nothing left to pick.</p>
              <Button variant="secondary" to="/warehouse/packing">Go to packing</Button>
            </section>
          )}
          <aside className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Up next ({Math.max(0, queue.length - 1)})</h2>
            <ul className="divide-y divide-border">
              {queue.slice(1).map((o) => <li key={o.id} className="px-lg py-sm font-body text-body-sm"><span className="tabular-nums text-on-surface">{o.bin}</span> · {o.qty} × {o.name}</li>)}
              {queue.length <= 1 && <li className="px-lg py-md font-body text-body-sm text-logo-slate">No more picks.</li>}
            </ul>
          </aside>
        </div>
      )}
      <Modal open={Boolean(short)} onClose={() => setShort(null)} title="Report a short pick" size="sm">
        {short && <ShortForm order={short} busy={busy === 'short'} onCancel={() => setShort(null)} onSubmit={async (found) => { if (await run('short', () => reportShortPick(short.id, found), 'Reported. The order goes back for allocation and the shelf is flagged for a count.')) { setShort(null); setBinScan(null); reload(); } }} />}
      </Modal>
    </PortalPage>
  );
}

function ShortForm({ order, busy, onCancel, onSubmit }) {
  const [found, setFound] = useState('0');
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(Number(found)); }} className="space-y-lg">
      <p className="font-body text-body-sm">The order needs {order.qty} × {order.name} from {order.bin}.</p>
      <Field type="number" min="0" max={order.qty - 1} inputMode="numeric" label="How many are on the shelf?" value={found} onChange={(e) => setFound(e.target.value)} />
      <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" variant="danger" loading={busy}>Report short</Button></div>
    </form>
  );
}
ShortForm.propTypes = { order: PropTypes.object.isRequired, busy: PropTypes.bool, onCancel: PropTypes.func.isRequired, onSubmit: PropTypes.func.isRequired };
