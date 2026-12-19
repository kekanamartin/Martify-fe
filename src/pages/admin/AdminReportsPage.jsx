import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ColumnChart from '../../components/portal/ColumnChart';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { REPORTS, getAdminDashboard, runReport } from '../../services/adminApi';
import { downloadCsv } from '../../utils/csv';
import { formatDate, formatRand } from '../../utils/format';

/** Reports (Stitch "Reports & Business Intelligence"): the reports in planning doc 2.14, as CSV. */
export default function AdminReportsPage() {
  usePageTitle('Reports');
  const [run, busy] = useAction();
  const { data, loading } = useAsync(() => getAdminDashboard(), []);
  const chart = (data?.gmvDaily ?? []).map((d) => ({ label: formatDate(d.date, { day: 'numeric' }), detail: formatDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }), value: d.amount }));

  return (
    <PortalPage title="Reports" description="Download any report as CSV. Every export is recorded in the audit log.">
      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
        <h2 className="font-title text-title-md mb-sm">Marketplace sales, last 30 days</h2>
        {loading ? <Skeleton className="h-[220px]" /> : <ColumnChart data={chart} format={formatRand} title="Daily marketplace sales in rand, last 30 days" labelEvery={5} />}
      </section>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
        {REPORTS.map((r, i) => (
          <li key={r.id} className="stagger-item bg-surface border border-border rounded-md p-lg flex items-start gap-md" style={{ '--i': i }}>
            <Icon name={r.id === 'reconciliation' || r.id === 'vat' ? 'receipt_long' : 'bar_chart'} className="text-title-md text-primary mt-[2px]" />
            <div className="flex-1 min-w-0">
              <h3 className="font-body text-body-medium text-on-surface">{r.name}</h3>
              <p className="font-body text-body-sm text-logo-slate">{r.description}</p>
            </div>
            <Button size="sm" variant="secondary" icon="download" loading={busy === r.id} onClick={() => run(r.id, async () => downloadCsv(`martify-${r.id}.csv`, await runReport(r.id)), `${r.name} downloaded.`)}>CSV</Button>
          </li>
        ))}
      </ul>
    </PortalPage>
  );
}
