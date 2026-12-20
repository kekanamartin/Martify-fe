import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Field from '../../components/ui/Field';
import OpsList from '../../components/ops/OpsList';
import { rp } from '../../services/logisticsApi';
import { formatDateTime, formatRand } from '../../utils/format';

/** Fee records: what this Retail Point earned per collection and per return. Payout is handled in a later module. */
export default function RetailTransactionsPage() {
  usePageTitle('Fee Records');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const query = useAsync(() => rp.fees({ ...(from && { from }), ...(to && { to }) }), [from, to]);
  return (
    <PortalPage title="Fee records" description="Fees recorded for collections and returns. Payouts to Retail Points start in a later module.">
      <div className="flex flex-wrap gap-md"><Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      <AsyncState query={query}>
        {(r) => (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
              <StatCard icon="how_to_reg" label="Collections" value={r.totals.collections} hint={formatRand(r.totals.collectionFees)} />
              <StatCard icon="assignment_return" label="Returns" value={r.totals.returns} hint={formatRand(r.totals.returnFees)} />
              <StatCard icon="payments" label="Total recorded" value={formatRand(r.totals.total)} />
            </div>
            <OpsList query={{ ...query, data: r }} empty="No fees recorded" emptyText="A fee is recorded each time a parcel is collected or a return is taken in." emptyIcon="receipt_long"
              columns={[{ key: 'at', header: 'When', render: (f) => formatDateTime(f.at) }, { key: 'type', header: 'For', render: (f) => (f.type === 'COLLECTION' ? 'Collection' : 'Return') }, { key: 'amount', header: 'Amount', align: 'right', render: (f) => formatRand(f.amount) }]} />
          </>
        )}
      </AsyncState>
    </PortalPage>
  );
}
