import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorWallet } from '../../services/vendorApi';
import { cx, formatDate, formatRand } from '../../utils/format';

const signed = (n) => (n === 0 ? '—' : `${n < 0 ? '−' : ''}${formatRand(Math.abs(n))}`);

/**
 * Vendor wallet (Stitch "Wallet & Earnings"). Sales settle net of commission and fees
 * once an order has been delivered or collected for 7 days; until then they are "clearing".
 */
export default function VendorWalletPage() {
  usePageTitle('Wallet & Earnings');
  const { data, loading } = useAsync(() => getVendorWallet(), []);
  const [type, setType] = useState('all');
  const tx = (data?.transactions ?? []).filter((t) => type === 'all' || t.type === type);

  const exportCsv = () => {
    const rows = [['Date', 'Reference', 'Description', 'Type', 'Gross', 'Commission', 'Fees', 'Net'], ...data.transactions.map((t) => [t.at.slice(0, 10), t.ref, t.description, t.type, t.gross, t.commission, t.fees, t.net])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'klang-wallet.csv' });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <PortalPage title="Wallet & earnings" description={`Sales clear ${data?.rules.clearanceDays ?? 7} days after delivery or collection, net of commission and fees.`} actions={<><Button variant="secondary" icon="download" onClick={exportCsv} disabled={!data}>Export CSV</Button><Button icon="payments" to="/vendor/payouts">Request payout</Button></>}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md sm:gap-lg">
        {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard index={0} icon="account_balance_wallet" label="Available for payout" value={formatRand(data.available)} hint={`Minimum payout R${data.rules.minimum}`} />
            <StatCard index={1} icon="hourglass_top" label="Clearing" value={formatRand(data.pending)} hint="Orders delivered under 7 days ago" />
            <StatCard index={2} icon="savings" label="Paid out this year" value={formatRand(data.paidOutThisYear)} hint={`To ${data.bank.bankName} •••• ${data.bank.accountLast4}`} />
          </>
        )}
      </div>

      <Tabs value={type} onChange={setType} tabs={['all', 'Sale', 'Refund', 'Warehouse fee', 'Payout'].map((v) => ({ value: v, label: v === 'all' ? 'All' : v === 'Sale' ? 'Sales' : v === 'Refund' ? 'Refunds' : v === 'Payout' ? 'Payouts' : 'Fees' }))} />

      {loading ? <Skeleton className="h-64" /> : (
        <div className="bg-surface border border-border rounded-md overflow-x-auto">
          <table className="w-full min-w-[720px] text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>
                {['Date', 'Description', 'Gross', 'Commission', 'Fees', 'Net'].map((h, i) => <th key={h} scope="col" className={cx('px-lg py-md font-normal', i > 1 && 'text-right')}>{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tx.map((t) => (
                <tr key={t.id}>
                  <td className="px-lg py-md whitespace-nowrap tabular-nums text-logo-slate">{formatDate(t.at)}</td>
                  <td className="px-lg py-md"><p className="text-on-surface">{t.description}</p><p className="font-label text-label text-logo-slate tabular-nums">{t.ref}</p></td>
                  <td className="px-lg py-md text-right tabular-nums">{signed(t.gross)}</td>
                  <td className="px-lg py-md text-right tabular-nums text-logo-slate">{signed(t.commission)}</td>
                  <td className="px-lg py-md text-right tabular-nums text-logo-slate">{signed(t.fees)}</td>
                  <td className={cx('px-lg py-md text-right tabular-nums font-medium', t.net < 0 ? 'text-on-surface' : 'text-success')}>{t.net > 0 ? '+' : ''}{signed(t.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalPage>
  );
}
