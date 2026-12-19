import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorPayouts, requestPayout } from '../../services/vendorApi';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRand } from '../../utils/format';

/**
 * Payouts (Stitch "Payout Requests"). Weekly payouts of cleared funds, minimum R100,
 * to a verified bank account only. PayFast fees are carried by Martify.
 */
export default function VendorPayoutsPage() {
  usePageTitle('Payouts');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getVendorPayouts(), []);
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const p = await requestPayout(Math.round(Number(amount.replace(/[^\d.]/g, '')) * 100) / 100);
      toast(`Payout ${p.id} requested. It is paid in the next weekly run.`);
      setAmount('');
      reload();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading || !data) return <PortalPage title="Payouts"><Skeleton className="h-96" /></PortalPage>;
  const { bank, rules } = data;
  const waiting = data.payouts.some((p) => p.status === 'Requested');
  const canRequest = bank.verified && data.available >= rules.minimum && !waiting;

  return (
    <PortalPage title="Payouts" description={`${rules.schedule} payouts of cleared earnings to your verified bank account.`}>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-lg items-start">
        <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
          <div>
            <p className="font-label text-label text-logo-slate">Available for payout</p>
            <p className="font-display text-hero-display-mobile text-on-surface tabular-nums">{formatRand(data.available)}</p>
          </div>
          {!bank.verified && <p role="alert" className="flex gap-sm rounded-md bg-muted p-md font-body text-body-sm text-error"><Icon name="error" />Your bank account is waiting for verification. Payouts are paused until Martify confirms it.</p>}
          {waiting && <p className="flex gap-sm rounded-md bg-muted p-md font-body text-body-sm"><Icon name="schedule" className="text-primary" />You have a payout waiting for the next run.</p>}
          <div className="flex flex-col sm:flex-row sm:items-end gap-sm">
            <Field label="Amount (R)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={err} hint={`Minimum R${rules.minimum}`} className="flex-1" disabled={!canRequest} />
            <Button variant="secondary" disabled={!canRequest} onClick={() => setAmount(String(data.available))} className="sm:mb-[22px]">Withdraw all</Button>
          </div>
          <Button type="submit" block loading={busy} disabled={!canRequest} icon="send_money">Request payout</Button>
          <p className="font-body text-body-sm text-logo-slate">Martify pays the PayFast fees.</p>
        </form>

        <aside className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Bank account</h2>
            {bank.verified ? <Badge tone="success" size="sm">Verified</Badge> : <Badge tone="danger" size="sm">Not verified</Badge>}
          </div>
          <dl className="font-body text-body-sm space-y-xs">
            <div className="flex justify-between gap-md"><dt className="text-logo-slate">Bank</dt><dd>{bank.bankName}</dd></div>
            <div className="flex justify-between gap-md"><dt className="text-logo-slate">Account</dt><dd className="tabular-nums">•••• {bank.accountLast4}</dd></div>
            <div className="flex justify-between gap-md"><dt className="text-logo-slate">Holder</dt><dd className="text-right">{bank.accountHolder}</dd></div>
          </dl>
          <Button variant="link" to="/vendor/profile">Change bank details</Button>
        </aside>
      </div>

      <section className="bg-surface border border-border rounded-md overflow-hidden">
        <h2 className="font-title text-title-md text-on-surface px-lg py-md border-b border-border">Payout history</h2>
        <ul className="divide-y divide-border">
          {data.payouts.map((p) => (
            <li key={p.id} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_1fr_auto_auto] items-center gap-x-lg gap-y-xs px-lg py-md">
              <div><p className="font-body text-body-medium tabular-nums">{p.id}</p><p className="font-label text-label text-logo-slate">Requested {formatDate(p.requestedAt)}</p></div>
              <p className="hidden sm:block font-body text-body-sm text-logo-slate">{p.paidAt ? `Paid ${formatDate(p.paidAt)}` : 'Next weekly run'} · {p.account}</p>
              <StatusBadge status={p.status} size="sm" />
              <p className="font-body text-body-medium tabular-nums text-right col-span-2 sm:col-span-1">{formatRand(p.amount)}</p>
            </li>
          ))}
        </ul>
      </section>
    </PortalPage>
  );
}
