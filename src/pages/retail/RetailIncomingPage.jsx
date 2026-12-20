import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import usePaged from '../../hooks/usePaged';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Switch from '../../components/ui/Switch';
import Tabs from '../../components/ui/Tabs';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import ScanBox from '../../components/ops/ScanBox';
import Section from '../../components/ops/Section';
import { rp } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Receive parcels by scanning the label. Put on the shelf now, or later. Manifests and differences are below. */
export default function RetailIncomingPage() {
  usePageTitle('Receive Parcels');
  const [tab, setTab] = useState('expected');
  const [shelf, setShelf] = useState(true);
  const [damaged, setDamaged] = useState(false);
  const list = usePaged(rp.parcels, { view: tab });
  const manifests = useAsync(() => rp.manifests(), []);
  const discr = useAsync(() => rp.discrepancies(), []);
  const [open, setOpen] = useState(null);
  const [res, setRes] = useState(null);
  const [run, busy] = useAction();
  const onScan = async (code) => {
    const r = await rp.receive({ trackingNumber: code.toUpperCase(), markReady: shelf && !damaged, damaged });
    list.query.reload(); manifests.reload();
    return r.status === 'READY' ? `${r.trackingNumber} is on the shelf. The customer was sent a collection code.` : `${r.trackingNumber} received. Put it on the shelf when you are ready.`;
  };
  const markReady = async (p) => { if (await run(p.id, () => rp.ready(p.id), 'Parcel is on the shelf. The customer was sent a collection code.')) list.query.reload(); };
  const complete = async () => { const r = await run('c', () => rp.completeManifest(open.id)); if (r) { setRes(r); setOpen(null); manifests.reload(); discr.reload(); } };
  return (
    <PortalPage title="Receive parcels" description="Scan each parcel when it arrives from the distribution centre.">
      <Section title="Scan a parcel">
        <Switch checked={shelf} onChange={setShelf} label="Put it on the shelf now" description="The customer gets their collection code straight away." />
        <Switch checked={damaged} onChange={setDamaged} label="The parcel is damaged" />
        <ScanBox label="Scan the parcel label or type the tracking number (it starts with MTR)" placeholder="MTR…" onScan={onScan} />
      </Section>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'expected', label: 'On the way' }, { value: 'received', label: 'Received, not on shelf' }]} />
      <ServerTable query={list.query} onPage={list.setPage} empty={tab === 'expected' ? 'No parcels on the way' : 'No parcels waiting for the shelf'} emptyIcon="move_to_inbox" emptyText="Parcels appear here when the distribution centre sends them."
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'weightKg', header: 'Weight', align: 'right', render: (p) => `${p.weightKg} kg` },
          { key: 'status', header: 'Status', render: (p) => p.parcelStatusLabel },
          { key: 'act', header: '', render: (p) => p.status === 'RECEIVED' && <span className="flex justify-end"><Button size="sm" loading={busy === p.id} onClick={() => markReady(p)}>Put on shelf</Button></span> },
        ]} />
      <Section title="Manifests arriving here">
        <OpsList query={manifests} onRowClick={setOpen} empty="No manifests" emptyIcon="list_alt"
          columns={[{ key: 'reference', header: 'Manifest', render: (m) => <span className="font-medium text-primary">{m.reference}</span> }, { key: 'n', header: 'Received', align: 'right', render: (m) => `${m.parcels.filter((p) => p.received).length}/${m.parcels.length}` }, { key: 'status', header: 'Status', render: (m) => <Pill code={m.status} /> }, { key: 'at', header: 'Created', render: (m) => formatDateTime(m.createdAt) }]} />
      </Section>
      <Section title="Differences">
        <OpsList query={discr} empty="No differences" emptyIcon="task_alt"
          columns={[{ key: 'trackingNumber', header: 'Parcel', render: (d) => d.trackingNumber ?? '–' }, { key: 'kind', header: 'Kind', render: (d) => <Pill code={d.kind} /> }, { key: 'note', header: 'Note', render: (d) => d.note ?? '–' }, { key: 'state', header: 'State', render: (d) => (d.resolved ? `Resolved: ${d.resolutionNote ?? ''}` : 'Open') }]} />
      </Section>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.reference ?? 'Manifest'} size="md">
        {open && (
          <div className="space-y-md">
            <ul className="divide-y divide-border">{open.parcels.map((p) => <li key={p.trackingNumber} className="py-sm flex justify-between gap-md font-body text-body-sm"><span className="font-medium">{p.trackingNumber}</span><span className="text-logo-slate">{p.received ? 'Received' : 'Not received yet'}</span></li>)}</ul>
            {open.status === 'DISPATCHED' && <Button size="lg" icon="task_alt" loading={busy === 'c'} onClick={complete}>Close this manifest</Button>}
            {open.status === 'DISPATCHED' && <p className="font-body text-body-sm text-logo-slate">Closing it turns every parcel you did not receive into a missing-parcel difference.</p>}
          </div>
        )}
      </Modal>
      <Modal open={Boolean(res)} onClose={() => setRes(null)} title="Manifest closed" size="sm">
        {res && <p className="font-body text-body-sm">{res.missing.length ? `Missing: ${res.missing.join(', ')}. They were logged as differences.` : 'Every parcel arrived.'}</p>}
      </Modal>
    </PortalPage>
  );
}
