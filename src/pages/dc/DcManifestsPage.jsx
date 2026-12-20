import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { dc } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Manifests coming in from warehouses and going out to Retail Points. */
export default function DcManifestsPage() {
  usePageTitle('Manifests');
  const [kind, setKind] = useState('WAREHOUSE_TO_DC');
  const query = useAsync(() => dc.manifests({ kind }), [kind]);
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const incoming = kind === 'WAREHOUSE_TO_DC';
  const act = async (key, fn, msg) => {
    const ok = await run(key, () => fn(open.id), msg);
    if (ok) { setOpen(null); query.reload(); }
  };
  return (
    <PortalPage title="Manifests" description="Loads arriving from warehouses and loads leaving for Retail Points.">
      <Tabs value={kind} onChange={setKind} tabs={[{ value: 'WAREHOUSE_TO_DC', label: 'Arriving' }, { value: 'DC_TO_RETAIL_POINT', label: 'Leaving' }]} />
      <OpsList query={query} onRowClick={setOpen} empty="No manifests" emptyText={incoming ? 'Manifests appear when a warehouse sends parcels to this centre.' : 'Manifests are created when you allocate parcels.'} emptyIcon="list_alt"
        columns={[
          { key: 'reference', header: 'Manifest', render: (m) => <span className="font-medium text-primary">{m.reference}</span> },
          { key: 'to', header: incoming ? 'From' : 'To', render: (m) => (incoming ? 'Warehouse' : m.toRetailPoint?.name ?? '–') },
          { key: 'route', header: 'Route', render: (m) => m.routeName ?? '–' },
          { key: 'n', header: 'Parcels', align: 'right', render: (m) => `${m.parcels.filter((p) => p.received).length}/${m.parcels.length}` },
          { key: 'status', header: 'Status', render: (m) => <Pill code={m.status} /> },
          { key: 'at', header: 'Created', render: (m) => formatDateTime(m.createdAt) },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.reference ?? 'Manifest'} size="md">
        {open && (
          <div className="space-y-md">
            <ul className="divide-y divide-border">
              {open.parcels.map((p) => <li key={p.trackingNumber} className="py-sm flex justify-between gap-md font-body text-body-sm"><span className="font-medium">{p.trackingNumber}</span><span className="text-logo-slate">{incoming ? (p.received ? 'Scanned in' : 'Not scanned in') : (p.received ? 'Received at Retail Point' : 'Not received yet')}</span></li>)}
            </ul>
            {!incoming && open.status === 'OPEN' && <Button size="lg" icon="local_shipping" loading={busy === 'd'} disabled={!open.parcels.length} onClick={() => act('d', dc.dispatchManifest, 'Manifest dispatched. A courier task was created for the Retail Point.')}>Dispatch this manifest</Button>}
            {incoming && open.status === 'DISPATCHED' && (
              <div className="space-y-sm">
                <p className="font-body text-body-sm text-logo-slate">When every parcel is scanned in, close the manifest. Any parcel not scanned in becomes a missing-parcel difference.</p>
                <Button size="lg" icon="task_alt" loading={busy === 'c'} onClick={() => act('c', dc.completeManifest, 'Manifest closed.')}>Close this manifest</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
