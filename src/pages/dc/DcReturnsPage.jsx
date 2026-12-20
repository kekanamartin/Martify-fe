import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { dc } from '../../services/logisticsApi';
import { REFUND_STATUS } from '../../components/finance/labels';
import { formatDate, formatRand } from '../../utils/format';

/** Read-only: where the returns of parcels that passed through this centre stand, and whether the customer has been refunded. */
export default function DcReturnsPage() {
  usePageTitle('Returns and refunds');
  const query = useAsync(() => dc.returns({}), []);
  return (
    <PortalPage title="Returns and refunds" description="Returns for parcels that passed through this centre. You can look but not change anything here.">
      <OpsList query={query} empty="No returns yet" emptyText="Returns for parcels you handled appear here." emptyIcon="assignment_return"
        columns={[
          { key: 'reference', header: 'Return', render: (r) => <span className="font-medium">{r.reference}</span> },
          { key: 'parcel', header: 'Parcel', render: (r) => <>{r.subOrderNumber}<span className="block font-label text-label text-logo-slate">{r.trackingNumber ?? ''}</span></> },
          { key: 'status', header: 'Return status', render: (r) => <Pill code={r.status} /> },
          { key: 'refund', header: 'Refund', render: (r) => (r.refund ? `${REFUND_STATUS[r.refund.status] ?? 'Pending'}: ${formatRand(r.refund.amount)}` : r.refundStatus === 'NOT_REQUIRED' ? 'None' : 'After the goods are checked in') },
          { key: 'requestedAt', header: 'Requested', render: (r) => formatDate(r.requestedAt) },
        ]} />
    </PortalPage>
  );
}
