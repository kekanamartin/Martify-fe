import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import ParcelQueue from '../../components/ops/ParcelQueue';
import { printParcelLabel } from '../../components/ops/printLabel';
import { wh } from '../../services/logisticsApi';
import { useToast } from '../../context/ToastContext';

/** Packed parcels: print the label and dispatch. Home deliveries go to a courier task, Retail Point parcels to a manifest. */
export default function WarehouseDispatchPage() {
  usePageTitle('Dispatch');
  const { toast } = useToast();
  const [tab, setTab] = useState('packed');
  const [confirm, setConfirm] = useState(null);
  const [tick, setTick] = useState(0);
  const [run, busy] = useAction();
  const print = (p) => { if (!printParcelLabel(p)) toast('Your browser blocked the label window. Allow pop-ups for this site and try again.', { tone: 'error' }); };
  const go = async () => {
    const p = confirm;
    const res = await run('d', () => wh.dispatch(p.id), (r) => (r.manifest ? `Dispatched on manifest ${r.manifest}.` : 'Dispatched. A courier task was created.'));
    if (res) { setConfirm(null); setTick((t) => t + 1); }
  };
  return (
    <PortalPage title="Dispatch" description="Print the label, stick it on the parcel and send it on its way.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'packed', label: 'Ready to dispatch' }, { value: 'dispatched', label: 'Dispatched' }]} />
      <ParcelQueue key={`${tab}${tick}`} view={tab} empty={tab === 'packed' ? 'Nothing to dispatch' : 'Nothing dispatched yet'} emptyText="Packed parcels appear here."
        extra={[{ key: 'act', header: '', render: (p) => (
          <span className="flex gap-xs justify-end" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant="secondary" icon="print" onClick={() => print(p)}>Label</Button>
            {tab === 'packed' && <Button size="sm" icon="local_shipping" onClick={() => setConfirm(p)}>Dispatch</Button>}
          </span>
        ) }]} />
      <Modal open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Dispatch this parcel?" size="sm">
        {confirm && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">{confirm.trackingNumber} · {confirm.packedWeightKg} kg · {confirm.destination.type === 'RETAIL_POINT' ? `to ${confirm.destination.name} through the distribution centre` : 'home delivery by courier'}.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setConfirm(null)}>Not yet</Button><Button loading={busy === 'd'} onClick={go}>Dispatch</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
