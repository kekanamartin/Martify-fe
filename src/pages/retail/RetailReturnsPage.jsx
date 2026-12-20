import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import OpsList from '../../components/ops/OpsList';
import ScanBox from '../../components/ops/ScanBox';
import Section from '../../components/ops/Section';
import { rp } from '../../services/logisticsApi';
import { label } from '../../components/ops/status';
import { formatDate } from '../../utils/format';

/** A customer brings back an approved return. Type or scan the return reference (RET-…) from their message. */
export default function RetailReturnsPage() {
  usePageTitle('Customer Returns');
  const query = useAsync(() => rp.returns(), []);
  const onScan = async (code) => {
    await rp.dropOff(code.toUpperCase());
    query.reload();
    return `Return ${code.toUpperCase()} taken in. It is on its way to the warehouse and the return fee was recorded.`;
  };
  return (
    <PortalPage title="Customer returns" description="Customers who chose to drop their return off here.">
      <Section title="Take in a return">
        <ScanBox label="Return reference" placeholder="RET-26-000001" onScan={onScan} />
      </Section>
      <Section title="Approved returns expected here">
        <OpsList query={query} empty="No returns expected" emptyText="Approved drop-off returns for this Retail Point appear here." emptyIcon="assignment_return"
          columns={[
            { key: 'reference', header: 'Return', render: (r) => <span className="font-medium text-primary">{r.reference}</span> },
            { key: 'orderNumber', header: 'Order' },
            { key: 'reason', header: 'Reason', render: (r) => label(r.reason) },
            { key: 'items', header: 'Items', align: 'right', render: (r) => r.items.reduce((n, i) => n + i.quantity, 0) },
            { key: 'refund', header: 'Refund', render: (r) => (r.refund ? (r.refund.status === 'COMPLETED' ? 'Refunded' : 'Pending') : r.refundStatus === 'NOT_REQUIRED' ? 'None' : 'After check-in') },
            { key: 'at', header: 'Approved', render: (r) => (r.decidedAt ? formatDate(r.decidedAt) : '–') },
          ]} />
      </Section>
    </PortalPage>
  );
}
