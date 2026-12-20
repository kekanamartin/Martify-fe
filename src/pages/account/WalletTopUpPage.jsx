import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { wallet } from '../../services/financeApi';
import { redirectToPayFast } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';
import { formatRand } from '../../utils/format';

/** Wallet top-up through PayFast. Hidden while the switch in Settings is off (the API refuses it too). */
export default function WalletTopUpPage() {
  usePageTitle('Wallet top-up');
  const { toast } = useToast();
  const query = useAsync(() => wallet.summary(), []);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e, room) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value >= 1)) { setError('Enter at least R1.00.'); return; }
    if (value > room) { setError(`You can add up to ${formatRand(room)}.`); return; }
    setBusy(true);
    try {
      const res = await wallet.startTopUp(value);
      redirectToPayFast(res.redirect);
    } catch (err) {
      setBusy(false);
      setError(err.fields?.amount ?? err.message);
      toast(err.message, { tone: 'error' });
    }
  };

  return (
    <PortalPage title="Top up your wallet" description="Add credit with PayFast." crumbs={[{ label: 'Martify Wallet', to: '/account/wallet' }, { label: 'Top up' }]}>
      <AsyncState query={query}>
        {(w) => (!w.topUp.enabled ? (
          <EmptyState icon="lock" title="Top-ups are not available yet" action={<Button to="/account/wallet">Back to my wallet</Button>}>Adding money to the wallet is switched off for now. Refund credit still goes to your wallet and you can use it at checkout.</EmptyState>
        ) : (
          <form onSubmit={(e) => submit(e, w.topUp.room)} noValidate className="max-w-md space-y-lg bg-surface border border-border rounded-md p-lg sm:p-xl">
            <p className="font-body text-body-sm text-logo-slate">Your balance is {formatRand(w.available)}. You can add up to {formatRand(w.topUp.room)} (wallet limit {formatRand(w.topUp.limit)}).</p>
            <Field label="Amount (R)" type="number" inputMode="decimal" min="1" step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} error={error} required />
            <ul className="list-disc pl-lg font-label text-label text-logo-slate space-y-xs">
              <li>Top-up money can only be used to pay for Martify orders.</li>
              <li>It cannot be sent to another account and cannot be paid out as cash.</li>
            </ul>
            <Button type="submit" loading={busy} icon="lock">Pay with PayFast</Button>
          </form>
        ))}
      </AsyncState>
    </PortalPage>
  );
}
