import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import StatCard from '../../components/portal/StatCard';
import Badge from '../../components/ui/Badge';
import Field from '../../components/ui/Field';
import Skeleton from '../../components/ui/Skeleton';
import { vendorFin } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

/** Commission statement: for each delivered item the rule, the rate, what it was applied to and the result. Refunds show as commission given back. */
export default function VendorCommissionsPage() {
  usePageTitle('Commissions');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { query, setPage } = usePaged((p) => vendorFin.commissions(p), { ...(from && { from }), ...(to && { to }) }, 20);
  const totals = useAsync(() => vendorFin.commissions({ pageSize: 1, ...(from && { from }), ...(to && { to }) }), [from, to]);
  const t = totals.data?.totals;
  return (
    <PortalPage title="Commissions" description="Martify acts as your agent and keeps a commission on each delivered item. The rate comes from the rule in force on the day of the order.">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        {!t ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />) : (
          <>
            <StatCard index={0} icon="shopping_bag" label="Sales (commission base)" value={formatRand(t.sales)} />
            <StatCard index={1} icon="percent" label="Commission" value={formatRand(t.commission)} hint="After commission given back on refunds" />
            <StatCard index={2} icon="receipt_long" label="VAT in the commission" value={formatRand(t.commissionVat)} hint={t.vatRegistered ? 'You are VAT registered' : 'Shown when Martify is VAT registered'} />
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-md"><Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      <ServerTable
        query={query} onPage={setPage} empty="No commission yet" emptyText="Commission is recorded when an item is delivered." minWidth={900}
        columns={[
          { key: 'at', header: 'Date', render: (r) => r.atText },
          { key: 'item', header: 'Item', render: (r) => <span>{r.item}<span className="block font-label text-label text-logo-slate">{r.parcel} · × {r.quantity}</span></span> },
          { key: 'rule', header: 'Rule', render: (r) => <span>{r.rule}<span className="block font-label text-label text-logo-slate">{r.ratePct}% of {formatRand(r.baseAmount)}</span></span> },
          { key: 'kind', header: 'Type', render: (r) => (r.kind === 'SALE' ? <Badge size="sm">Sale</Badge> : <Badge tone="info" size="sm">Given back</Badge>) },
          { key: 'commission', header: 'Commission', align: 'right', render: (r) => `${r.kind === 'SALE' ? '' : '−'}${formatRand(r.commission)}` },
          { key: 'vat', header: 'VAT in it', align: 'right', render: (r) => (r.commissionVat ? formatRand(r.commissionVat) : '—') },
        ]}
      />
    </PortalPage>
  );
}
