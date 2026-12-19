import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getCommissionStatements } from '../../services/vendorApi';
import { RATE_CARD } from '../../data/mockVendorPortal';
import { formatRand } from '../../utils/format';

const neg = (n) => (n ? `−${formatRand(Math.abs(n))}` : '—');

/** Commission statements (Stitch "Commission Statements"): monthly totals and the rate card. */
export default function VendorCommissionsPage() {
  usePageTitle('Commission Statements');
  const { data, loading } = useAsync(() => getCommissionStatements(), []);
  if (loading || !data) return <PortalPage title="Commission statements"><Skeleton className="h-96" /></PortalPage>;

  return (
    <PortalPage title="Commission statements" description="Commission is charged per category on the selling price. There is no monthly fee.">
      <ul className="space-y-md">
        {data.statements.map((s, i) => {
          const net = s.gross + s.commission + s.warehouseFees + s.refunds;
          return (
            <li key={s.period} className="stagger-item bg-surface border border-border rounded-md p-lg sm:p-xl" style={{ '--i': i }}>
              <div className="flex flex-wrap items-center justify-between gap-sm mb-md">
                <h2 className="font-title text-title-md text-on-surface">{s.label}</h2>
                {s.inProgress ? <Badge tone="muted" size="sm">In progress</Badge> : <Button size="sm" variant="secondary" icon="picture_as_pdf" onClick={() => window.print()}>Statement PDF</Button>}
              </div>
              <dl className="grid grid-cols-2 md:grid-cols-5 gap-md font-body text-body-sm">
                <div><dt className="font-label text-label text-logo-slate">Gross sales</dt><dd className="tabular-nums">{formatRand(s.gross)}</dd></div>
                <div><dt className="font-label text-label text-logo-slate">Commission</dt><dd className="tabular-nums">{neg(s.commission)}</dd></div>
                <div><dt className="font-label text-label text-logo-slate">Warehouse fees</dt><dd className="tabular-nums">{neg(s.warehouseFees)}</dd></div>
                <div><dt className="font-label text-label text-logo-slate">Refunds</dt><dd className="tabular-nums">{neg(s.refunds)}</dd></div>
                <div className="col-span-2 md:col-span-1"><dt className="font-label text-label text-logo-slate">Net earnings</dt><dd className="font-title text-body-medium text-primary tabular-nums">{formatRand(net)}</dd></div>
              </dl>
            </li>
          );
        })}
      </ul>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Commission rates</h2>
          <ul className="divide-y divide-border font-body text-body-sm">
            {RATE_CARD.map((r) => (
              <li key={r.label} className="flex justify-between gap-md py-sm"><span>{r.label}</span><span className="tabular-nums">{Math.round(r.rate * 100)}%</span></li>
            ))}
          </ul>
        </section>
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Warehouse fees</h2>
          <ul className="divide-y divide-border font-body text-body-sm">
            <li className="flex justify-between py-sm"><span>Handling, small item</span><span className="tabular-nums">{formatRand(data.fees.small)}</span></li>
            <li className="flex justify-between py-sm"><span>Handling, medium item</span><span className="tabular-nums">{formatRand(data.fees.medium)}</span></li>
            <li className="flex justify-between py-sm"><span>Handling, large item</span><span className="tabular-nums">{formatRand(data.fees.large)}</span></li>
            <li className="flex justify-between gap-md py-sm"><span>Storage</span><span className="text-right">Free for {data.fees.freeStorageDays} days, then {formatRand(data.fees.storagePerItemWeek)} per item per week</span></li>
          </ul>
        </section>
      </div>
    </PortalPage>
  );
}
