import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { SETTLEMENT_STATUS } from '../../components/finance/labels';
import { vendorFin } from '../../services/financeApi';
import { formatRand } from '../../utils/format';

/** Settlement statements: one per payout run, with the lines, commission and VAT. Payouts run weekly and are paid by bank transfer. */
export default function VendorPayoutsPage() {
  usePageTitle('Payouts');
  const query = useAsync(() => vendorFin.settlements(), []);
  const [open, setOpen] = useState(null);
  return (
    <PortalPage title="Payouts" description="Paid weekly for orders delivered at least 7 days ago, from R100. Smaller amounts are added to the next payout.">
      <AsyncState query={query}>
        {(r) => (r.items.length === 0 ? <EmptyState icon="payments" title="No payouts yet">Your first payout appears after an order has been delivered for 7 days.</EmptyState> : (
          <div className="bg-surface border border-border rounded-md overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 640 }}>
              <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th className="px-lg py-md font-normal">Statement</th><th className="px-lg py-md font-normal">Date</th><th className="px-lg py-md font-normal text-right">Net payout</th><th className="px-lg py-md font-normal">Status</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {r.items.map((s) => (
                  <tr key={s.id}>
                    <td className="px-lg py-md font-medium">{s.reference}<span className="block font-label text-label text-logo-slate">{s.run}</span></td>
                    <td className="px-lg py-md text-logo-slate whitespace-nowrap">{s.paidAtText ?? s.createdAtText}</td>
                    <td className="px-lg py-md text-right tabular-nums">{formatRand(s.net)}</td>
                    <td className="px-lg py-md"><StatusBadge status={SETTLEMENT_STATUS[s.status]} size="sm" />{s.note && <span className="block font-label text-label text-logo-slate max-w-[240px]">{s.note}</span>}</td>
                    <td className="px-lg py-md text-right"><Button size="sm" variant="secondary" onClick={() => setOpen(s)}>Statement</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </AsyncState>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `Statement ${open.reference}` : ''} size="lg">
        {open && (
          <div className="space-y-lg font-body text-body-sm">
            <dl className="grid grid-cols-2 gap-md">
              <div><dt className="text-logo-slate">Gross sales (item value)</dt><dd className="tabular-nums">{formatRand(open.sales)}</dd></div>
              <div><dt className="text-logo-slate">Minus commission</dt><dd className="tabular-nums">{open.commission > 0 ? '−' : ''}{formatRand(Math.abs(open.commission))}{open.commissionVat ? ` (incl. VAT ${formatRand(open.commissionVat)})` : ''}</dd></div>
              <div><dt className="text-logo-slate">Minus refunds and recoveries</dt><dd className="tabular-nums">{open.refunds > 0 ? '−' : ''}{formatRand(open.refunds)}</dd></div>
              {open.other !== 0 && <div><dt className="text-logo-slate">Delivery and other</dt><dd className="tabular-nums">{formatRand(open.other)}</dd></div>}
              {open.vatRegistered && <div><dt className="text-logo-slate">VAT in your sales</dt><dd className="tabular-nums">{formatRand(open.salesVat)}</dd></div>}
              <div><dt className="text-logo-slate">Equals net payout</dt><dd className="tabular-nums font-medium">{formatRand(open.net)}</dd></div>
              {open.paidReference && <div><dt className="text-logo-slate">Bank reference</dt><dd>{open.paidReference}</dd></div>}
            </dl>
            <ul className="divide-y divide-border">{open.lines.map((l) => <li key={l.id} className="py-sm flex justify-between gap-md"><span>{l.description}</span><span className="tabular-nums">{formatRand(l.amount)}</span></li>)}</ul>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
