import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Switch from '../../components/ui/Switch';
import Field from '../../components/ui/Field';
import Section from '../../components/ops/Section';
import ScanBox from '../../components/ops/ScanBox';
import { dc } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Scan parcels in as they arrive from the warehouses. Parcels that were not expected are logged as extra. */
export default function DcIncomingPage() {
  usePageTitle('Incoming Parcels');
  const me = useAsync(() => dc.me(), []);
  const [damaged, setDamaged] = useState(false);
  const [dcId, setDcId] = useState('');
  const incoming = usePaged(dc.parcels, { view: 'incoming', ...(dcId && { dcId }) });
  const onScan = async (code) => {
    const r = await dc.scanIn({ trackingNumber: code.toUpperCase(), damaged, ...(dcId && { dcId }) });
    incoming.query.reload();
    const to = r.suggestedAllocation ? ` Goes to ${r.suggestedAllocation.name}: allocate it under Sorting.` : '';
    return `${r.parcel.trackingNumber} checked in${r.damaged ? ' and marked damaged' : ''}.${to}`;
  };
  const dcs = me.data?.dcs ?? [];
  return (
    <PortalPage title="Incoming parcels" description="Scan every parcel as it comes off the vehicle.">
      <Section title="Scan in">
        {dcs.length > 1 && <Field as="select" label="Centre" value={dcId} onChange={(e) => setDcId(e.target.value)} className="max-w-sm"><option value="">All my centres</option>{dcs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Field>}
        <Switch checked={damaged} onChange={setDamaged} label="The parcel looks damaged" />
        <ScanBox label="Scan the parcel label or type the tracking number (it starts with MTR)" placeholder="MTR…" onScan={onScan} />
      </Section>
      <Section title="Still on the way">
        <ServerTable query={incoming.query} onPage={incoming.setPage} empty="Nothing on the way" emptyText="Parcels dispatched from a warehouse to this centre appear here." emptyIcon="local_shipping"
          columns={[
            { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
            { key: 'rp', header: 'Going to', render: (p) => p.retailPoint?.name ?? 'Home delivery' },
            { key: 'weightKg', header: 'Weight', align: 'right', render: (p) => `${p.weightKg} kg` },
            { key: 'status', header: 'Status', render: (p) => p.statusLabel },
            { key: 'at', header: 'Arrived', render: (p) => (p.arrivedAt ? formatDateTime(p.arrivedAt) : '–') },
          ]} />
      </Section>
    </PortalPage>
  );
}
