import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import ColumnChart from '../../components/portal/ColumnChart';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getDcReport } from '../../services/opsApi';
import { downloadCsv } from '../../utils/csv';

/** DC performance reports (Stitch "DC Sortation & SLA Performance Reports"). Targets are not set yet, so only actuals are shown. */
export default function DcReportsPage() {
  usePageTitle('DC Reports');
  const { data } = useAsync(() => getDcReport(), []);
  const k = data?.kpis;
  return (
    <PortalPage title="Reports" description="Johannesburg DC · performance targets are not set yet, so these are actuals only."
      actions={<Button variant="secondary" icon="download" disabled={!data} onClick={() => downloadCsv('dc-gp-01-sorted-14d.csv', [['Day', 'Parcels sorted'], ...data.sorted.map((d) => [d.detail, d.value])])}>Export CSV</Button>}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard index={0} icon="move_to_inbox" label="Parcels received" value={k.received} />
            <StatCard index={1} icon="local_shipping" label="Parcels dispatched" value={k.dispatched} />
            <StatCard index={2} icon="report" label="Open discrepancies" value={k.openDiscrepancies} />
            <StatCard index={3} icon="fact_check" label="Returns inspected" value={k.returnsInspected} />
          </div>
          <section className="bg-surface border border-border rounded-md p-lg space-y-md"><h2 className="font-title text-title-md">Parcels sorted per day (last 14 days)</h2><ColumnChart title="Parcels sorted per day" data={data.sorted} format={(v) => `${v} parcels`} /></section>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Discrepancies by type</h2>
            <ul className="divide-y divide-border">{data.byType.map((t) => <li key={t.type} className="flex justify-between px-lg py-sm font-body text-body-sm"><span>{t.type}</span><span className="tabular-nums">{t.count}</span></li>)}</ul>
          </section>
        </>
      )}
    </PortalPage>
  );
}
