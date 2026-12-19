import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getRpWallet } from '../../services/opsApi';
import { downloadCsv } from '../../utils/csv';
import { formatRand } from '../../utils/format';

/** Earnings & statements (Stitch "Commission Earnings, Wallet & Statements"): R10 per collection and per return. */
export default function RetailWalletPage() {
  usePageTitle('Earnings & Wallet');
  const { data } = useAsync(() => getRpWallet(), []);
  return (
    <PortalPage title="Earnings" description={`You earn ${formatRand(data?.rate ?? 10)} for each customer collection and each accepted return. Martify pays weekly to your verified bank account.`}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
            <StatCard index={0} icon="payments" label="This month so far" value={formatRand(data.monthToDate)} />
            <StatCard index={1} icon="how_to_reg" label="Collections this month" value={data.statements[0].collections} />
            <StatCard index={2} icon="assignment_return" label="Returns this month" value={data.statements[0].returns} />
          </div>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Statements</h2>
            <ul className="divide-y divide-border">
              {data.statements.map((s) => (
                <li key={s.period} className="flex flex-col sm:flex-row sm:items-center gap-sm px-lg py-md">
                  <div className="flex-1"><p className="font-body text-body-medium">{s.label}</p><p className="font-label text-label text-logo-slate tabular-nums">{s.collections} collections · {s.returns} returns</p></div>
                  <span className="font-body text-body-medium tabular-nums">{formatRand(s.amount)}</span>
                  <StatusBadge status={s.status} size="sm" />
                  <Button size="sm" variant="ghost" icon="download" onClick={() => downloadCsv(`rp-04-statement-${s.period}.csv`, [['Period', 'Collections', 'Returns', 'Rate (R)', 'Total (R)'], [s.label, s.collections, s.returns, data.rate, s.amount]])}>CSV</Button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </PortalPage>
  );
}
