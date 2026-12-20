import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { dc } from '../../services/logisticsApi';

/** Sorting: put each parcel on the manifest to its Retail Point. The Retail Point on the order is the default. */
export default function DcScanningPage() {
  usePageTitle('Sorting & Allocation');
  const [tab, setTab] = useState('to_sort');
  const { query, setPage } = usePaged(dc.parcels, { view: tab });
  const [open, setOpen] = useState(null);
  const [route, setRoute] = useState('');
  const [run, busy] = useAction();
  const go = async () => {
    const ok = await run('a', () => dc.allocate(open.id, route ? { routeName: route } : {}), (r) => `Allocated to manifest ${r.reference}${r.routeName ? ` (route ${r.routeName})` : ''}.`);
    if (ok) { setOpen(null); setRoute(''); query.reload(); }
  };
  return (
    <PortalPage title="Sorting and allocation" description="Put each parcel on the manifest for its Retail Point.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'to_sort', label: 'To sort' }, { value: 'sorted', label: 'Sorted' }]} />
      <ServerTable query={query} onPage={setPage} empty={tab === 'to_sort' ? 'Nothing to sort' : 'Nothing sorted yet'} emptyText="Parcels appear here once they are scanned in." emptyIcon="call_split"
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
          { key: 'rp', header: 'Retail Point', render: (p) => p.retailPoint?.name ?? 'None (home delivery)' },
          { key: 'weightKg', header: 'Weight', align: 'right', render: (p) => `${p.weightKg} kg` },
          { key: 'manifest', header: 'Manifest', render: (p) => p.allocatedTo?.reference ?? '–' },
          { key: 'act', header: '', render: (p) => tab === 'to_sort' && <span onClick={(e) => e.stopPropagation()} className="flex justify-end"><Button size="sm" icon="call_split" disabled={!p.retailPoint} onClick={() => setOpen(p)}>Allocate</Button></span> },
        ]} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Allocate this parcel" size="sm">
        {open && (
          <div className="space-y-md">
            <p className="font-body text-body-sm text-logo-slate">{open.trackingNumber} goes to {open.retailPoint?.name}.</p>
            <Field label="Route name (optional)" value={route} onChange={(e) => setRoute(e.target.value)} maxLength={60} hint="For example North loop. Parcels with the same route go on one vehicle." />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setOpen(null)}>Not yet</Button><Button loading={busy === 'a'} onClick={go}>Allocate</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
