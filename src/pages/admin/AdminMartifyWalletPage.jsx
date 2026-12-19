import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatCard from '../../components/portal/StatCard';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getMartifyLedger } from '../../services/adminApi';
import { downloadCsv } from '../../utils/csv';
import { cx, formatDateTime, formatRand } from '../../utils/format';

/** Martify's own operating wallet (Stitch "Martify Platform Treasury"): revenue in, costs out. */
export default function AdminMartifyWalletPage() {
  usePageTitle('Martify Wallet');
  const { data, loading } = useAsync(() => getMartifyLedger(), []);
  const income = (data ?? []).filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);
  const costs = (data ?? []).filter((l) => l.amount < 0).reduce((s, l) => s + l.amount, 0);
  const byCat = Object.entries((data ?? []).reduce((m, l) => ({ ...m, [l.category]: (m[l.category] ?? 0) + l.amount }), {})).sort((a, b) => b[1] - a[1]);

  const columns = [
    { key: 'at', header: 'Date', render: (l) => <span className="tabular-nums text-logo-slate whitespace-nowrap">{formatDateTime(l.at)}</span> },
    { key: 'category', header: 'Category' },
    { key: 'reference', header: 'Reference', render: (l) => <span><span className="text-on-surface">{l.reference}</span><br /><span className="font-label text-label text-logo-slate tabular-nums">{l.ref}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (l) => <span className={cx(l.amount > 0 && 'text-success')}>{l.amount > 0 ? '+' : '−'}{formatRand(Math.abs(l.amount))}</span> },
  ];

  return (
    <PortalPage title="Martify wallet" description="Commission and fee income, less PayFast fees, Retail Point and delivery costs, and Martify-funded coupons."
      actions={<Button variant="secondary" icon="download" disabled={!data} onClick={() => downloadCsv('martify-treasury.csv', [['Ref', 'Date', 'Category', 'Reference', 'Amount'], ...data.map((l) => [l.ref, l.at, l.category, l.reference, l.amount])])}>Export ledger</Button>}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />) : (
          <>
            <StatCard index={0} icon="trending_up" label="Income" value={formatRand(income)} />
            <StatCard index={1} icon="trending_down" label="Costs" value={formatRand(Math.abs(costs))} />
            <StatCard index={2} icon="account_balance" label="Net revenue" value={formatRand(income + costs)} />
          </>
        )}
      </div>
      {!loading && (
        <section className="bg-surface border border-border rounded-md p-lg">
          <h2 className="font-title text-title-md mb-md">By category</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-xl gap-y-xs font-body text-body-sm">
            {byCat.map(([c, v]) => <li key={c} className="flex justify-between border-b border-border py-xs"><span>{c}</span><span className={cx('tabular-nums', v > 0 && 'text-success')}>{v > 0 ? '+' : '−'}{formatRand(Math.abs(v))}</span></li>)}
          </ul>
        </section>
      )}
      <DataTable columns={columns} rows={data ?? []} loading={loading} rowKey={(l) => l.ref} searchText={(l) => `${l.ref} ${l.category} ${l.reference}`} searchPlaceholder="Reference or category"
        filters={[{ value: 'all', label: 'All' }, { value: 'in', label: 'Income', test: (l) => l.amount > 0 }, { value: 'out', label: 'Costs', test: (l) => l.amount < 0 }]} />
    </PortalPage>
  );
}
