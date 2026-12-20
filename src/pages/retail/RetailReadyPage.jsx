import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { rp } from '../../services/logisticsApi';
import { daysText } from '../../components/ops/status';
import { formatDateTime } from '../../utils/format';

/** Parcels on the shelf waiting for the customer, with the days left. The code is never shown here. */
export default function RetailReadyPage() {
  usePageTitle('Ready for Collection');
  const [q, setQ] = useState('');
  const { query, setPage } = usePaged(rp.parcels, { view: 'ready', ...(q && { q }) });
  const [run, busy] = useAction();
  return (
    <PortalPage title="Ready for collection" description="Parcels on the shelf. Codes are only sent to customers, never shown here." actions={<Button icon="how_to_reg" to="/retail-point/collection">Customer collection</Button>}>
      <Field label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tracking or order number" className="max-w-sm" />
      <ServerTable query={query} onPage={setPage} empty="Nothing waiting" emptyText="Parcels appear here once you put them on the shelf." emptyIcon="inventory"
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'readyAt', header: 'Ready since', render: (p) => formatDateTime(p.readyAt) },
          { key: 'left', header: 'Time left', render: (p) => (p.holdExpired ? <Badge tone="danger" size="sm">Holding time over</Badge> : <span>{daysText(p.holdUntil)}{p.locked && <Badge tone="danger" size="sm" className="ml-sm">Locked</Badge>}</span>) },
          { key: 'act', header: '', render: (p) => !p.holdExpired && <span className="flex justify-end"><Button size="sm" variant="secondary" icon="send" loading={busy === p.id} onClick={() => run(p.id, () => rp.resend(p.id), 'A new code was sent to the customer. The old code no longer works.')}>Send new code</Button></span> },
        ]} />
    </PortalPage>
  );
}
