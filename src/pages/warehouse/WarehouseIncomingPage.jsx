import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import Tabs from '../../components/ui/Tabs';
import Button from '../../components/ui/Button';
import Pill from '../../components/ops/Pill';
import { wh } from '../../services/logisticsApi';
import { formatDate } from '../../utils/format';

const TABS = [
  { value: 'open', label: 'Waiting' },
  { value: 'RECEIVED', label: 'Received' },
  { value: 'RECEIVED_WITH_DIFFERENCES', label: 'With differences' },
  { value: 'all', label: 'All' },
];

/** Inbound shipments sent by vendors. Open one to receive it by scanning. */
export default function WarehouseIncomingPage() {
  usePageTitle('Inbound shipments');
  const nav = useNavigate();
  const [tab, setTab] = useState('open');
  // "Waiting" shows submitted ones first; the API filters by one status, so two lists are not needed: SUBMITTED then RECEIVING via the tab.
  const [sub, setSub] = useState('SUBMITTED');
  const status = tab === 'open' ? sub : tab === 'all' ? undefined : tab;
  const { query, setPage } = usePaged(wh.inbound, { status });
  return (
    <PortalPage title="Inbound shipments" description="Deliveries that vendors have sent to your warehouse.">
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'open' && (
        <div className="flex gap-sm">
          <Button size="sm" variant={sub === 'SUBMITTED' ? 'primary' : 'secondary'} onClick={() => setSub('SUBMITTED')}>Not started</Button>
          <Button size="sm" variant={sub === 'RECEIVING' ? 'primary' : 'secondary'} onClick={() => setSub('RECEIVING')}>Being received</Button>
        </div>
      )}
      <ServerTable query={query} onPage={setPage} empty="No shipments here" emptyText="Shipments appear when a vendor announces a delivery."
        onRowClick={(r) => nav(`/warehouse/receiving?id=${r.id}`)}
        columns={[
          { key: 'reference', header: 'Shipment', render: (r) => <span className="font-medium text-primary">{r.reference}</span> },
          { key: 'vendor', header: 'Vendor', render: (r) => r.vendor.name },
          { key: 'warehouse', header: 'Warehouse', render: (r) => r.warehouse.code },
          { key: 'units', header: 'Units', align: 'right', render: (r) => r.totals.expected },
          { key: 'expectedAt', header: 'Expected', render: (r) => (r.expectedAt ? formatDate(r.expectedAt) : '–') },
          { key: 'status', header: 'Status', render: (r) => <Pill code={r.status} /> },
          { key: 'go', header: '', render: (r) => ['SUBMITTED', 'RECEIVING'].includes(r.status) && <Button size="sm" to={`/warehouse/receiving?id=${r.id}`} onClick={(e) => e.stopPropagation()}>Receive</Button> },
        ]} />
    </PortalPage>
  );
}
