import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import FigureTiles from '../../components/finance/FigureTiles';
import { adminFin } from '../../services/financeApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatRand } from '../../utils/format';

const TYPE_LABEL = { CUSTOMER: 'Customers', VENDOR: 'Vendors', RETAIL_POINT: 'Retail Points', DELIVERY_PARTNER: 'Delivery partners', MARTIFY: 'Martify' };

/** Finance dashboard: balances of the five wallet types, pending payouts, refunds to watch and the reconciliation result. */
export default function AdminFinancePage() {
  usePageTitle('Finance');
  const { user } = useAuth();
  const query = useAsync(() => adminFin.overview(), []);
  const history = useAsync(() => adminFin.reconciliations(), []);
  const [run, busy] = useAction();
  const reconcile = async () => {
    const r = await run('rec', () => adminFin.runReconciliation(), (x) => (x.ok ? 'Everything adds up to the cent.' : `Found differences (largest ${formatRand(x.difference)}).`));
    if (r) { query.reload(); history.reload(); }
  };
  return (
    <PortalPage title="Finance" description="Where the money is, what is waiting to be paid out, and whether the books agree." actions={<><Button variant="secondary" icon="menu_book" to="/admin/ledger">Ledger</Button>{can(user, ['finance.manage']) && <Button icon="fact_check" loading={busy === 'rec'} onClick={reconcile}>Run reconciliation</Button>}</>}>
      <AsyncState query={query}>
        {(o) => (
          <div className="space-y-xl">
            <FigureTiles />
            <section aria-labelledby="rec" className={`rounded-md border p-lg flex flex-wrap items-center gap-md ${o.reconciliation ? (o.reconciliation.ok ? 'border-success bg-surface' : 'border-error bg-surface') : 'border-border bg-surface'}`}>
              <Icon name={o.reconciliation?.ok ? 'verified' : o.reconciliation ? 'warning' : 'help'} className={`text-title-md ${o.reconciliation?.ok ? 'text-success' : o.reconciliation ? 'text-error' : 'text-logo-slate'}`} />
              <div className="min-w-0 flex-1">
                <h2 id="rec" className="font-title text-body-medium text-on-surface">Reconciliation {o.reconciliation ? (o.reconciliation.ok ? 'agrees' : 'found differences') : 'has not run yet'}</h2>
                {o.reconciliation && <p className="font-body text-body-sm text-logo-slate">Last run {o.reconciliation.atText}. Money in {formatRand(o.reconciliation.details.moneyIn)}, out {formatRand(o.reconciliation.details.moneyOut)}, held in wallets {formatRand(o.reconciliation.details.held)}. {o.reconciliation.details.postings} postings checked.</p>}
                {o.reconciliation && !o.reconciliation.ok && (
                  <ul className="mt-xs font-body text-body-sm text-error list-disc pl-lg">{o.reconciliation.details.differences.map((d, i) => <li key={i}>{d.what} (difference {formatRand(d.amount)})</li>)}</ul>
                )}
              </div>
              <Badge tone={o.reconciliation ? (o.reconciliation.ok ? 'success' : 'danger') : 'info'}>{o.reconciliation ? (o.reconciliation.ok ? 'Reconciled' : 'Difference') : 'Not run'}</Badge>
            </section>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
              <StatCard index={0} icon="account_balance" label="Martify wallet" value={formatRand(o.martify.available)} hint={`Pending ${formatRand(o.martify.pending)}`} to="/admin/wallets/martify" />
              <StatCard index={1} icon="payments" label="Payouts waiting" value={formatRand(o.pendingPayouts.amount)} hint={`${o.pendingPayouts.count} vendors`} to="/admin/payouts" />
              <StatCard index={2} icon="currency_exchange" label="Refunds to watch" value={o.refundsToWatch} hint="Pending or failed" to="/admin/refunds" />
              <StatCard index={3} icon="gavel" label="Open disputes" value={o.openDisputes} to="/admin/refunds" />
            </div>
            <section aria-labelledby="bal" className="space-y-md">
              <h2 id="bal" className="font-title text-title-md text-on-surface">Balances by wallet type</h2>
              <div className="bg-surface border border-border rounded-md overflow-x-auto">
                <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 560 }}>
                  <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th className="px-lg py-md font-normal">Wallets</th><th className="px-lg py-md font-normal text-right">Available</th><th className="px-lg py-md font-normal text-right">Pending</th><th className="px-lg py-md font-normal text-right">Reserved</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {o.wallets.map((w) => <tr key={w.type}><td className="px-lg py-md">{TYPE_LABEL[w.type]} <span className="text-logo-slate">({w.count})</span></td><td className="px-lg py-md text-right tabular-nums">{formatRand(w.available)}</td><td className="px-lg py-md text-right tabular-nums">{formatRand(w.pending)}</td><td className="px-lg py-md text-right tabular-nums">{formatRand(w.reserved)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </section>
            <AsyncState query={history}>
              {(h) => (h.items.length > 1 ? (
                <section aria-labelledby="hist" className="space-y-sm"><h2 id="hist" className="font-title text-title-md text-on-surface">Recent checks</h2>
                  <ul className="divide-y divide-border bg-surface border border-border rounded-md">{h.items.slice(0, 6).map((x) => <li key={x.id} className="flex justify-between gap-md px-lg py-sm font-body text-body-sm"><span>{x.atText}</span><span className={x.ok ? 'text-success' : 'text-error'}>{x.ok ? 'Agrees' : `Difference ${formatRand(x.difference)}`}</span></li>)}</ul>
                </section>
              ) : null)}
            </AsyncState>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
