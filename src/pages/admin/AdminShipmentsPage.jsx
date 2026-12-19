import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import { getShipments } from '../../services/adminApi';
import { formatDateTime } from '../../utils/format';

/** Shipments (Stitch "Active Shipments"): every leg of every parcel, booked through Shipday. */
export default function AdminShipmentsPage() {
  usePageTitle('Shipments');
  const { data, loading } = useAsync(() => getShipments(), []);
  const [openId, setOpenId] = useOpenParam();
  const s = data?.find((x) => x.id === openId);

  const columns = [
    { key: 'id', header: 'Tracking ID', render: (x) => <span className="tabular-nums">{x.id}</span> },
    { key: 'orderId', header: 'Order', render: (x) => <span className="tabular-nums">#{x.orderId}</span> },
    { key: 'leg', header: 'Leg' },
    { key: 'to', header: 'Destination', render: (x) => <span className="max-w-[200px] truncate inline-block align-bottom">{x.to}</span> },
    { key: 'partner', header: 'Driver' },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
    { key: 'updatedAt', header: 'Updated', render: (x) => <span className="tabular-nums text-logo-slate whitespace-nowrap">{formatDateTime(x.updatedAt)}</span> },
  ];

  return (
    <PortalPage title="Shipments" description="Collections, line-haul and last-mile legs. All moves are booked with Shipday.">
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(x) => setOpenId(x.id)} minWidth={900} searchText={(x) => `${x.id} ${x.orderId} ${x.shipdayRef} ${x.to}`} searchPlaceholder="Tracking ID, order or Shipday ref"
        filters={[
          { value: 'active', label: 'Active', test: (x) => !['Delivered', 'Received'].includes(x.status) },
          { value: 'failed', label: 'Failed', test: (x) => x.status === 'Delivery failed' },
          { value: 'done', label: 'Completed', test: (x) => ['Delivered', 'Received'].includes(x.status) },
          { value: 'all', label: 'All' },
        ]} />
      <Drawer padded open={Boolean(s)} onClose={() => setOpenId(null)} title={s?.id ?? ''} footer={s && <Button block variant="secondary" icon="open_in_new" to={`/track-order?order=${s.orderId}`}>Public tracking page</Button>}>
        {s && (
          <div className="space-y-lg">
            <StatusBadge status={s.status} />
            {s.failReason && <p className="rounded-md bg-muted p-md font-body text-body-sm">Failed: {s.failReason}. Shipday will re-attempt or return it to the DC.</p>}
            <DetailList items={[['Order', `#${s.orderId}`], ['Leg', s.leg], ['From', s.fromName], ['To', s.to], ['Driver', s.partner], ['Shipday reference', s.shipdayRef], ['Last update', formatDateTime(s.updatedAt)]]} />
          </div>
        )}
      </Drawer>
    </PortalPage>
  );
}
