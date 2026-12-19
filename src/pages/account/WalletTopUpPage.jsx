import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getWallet, topUpWallet } from '../../services/accountApi';
import { useToast } from '../../context/ToastContext';
import { cx, formatRand } from '../../utils/format';

const PRESETS = [100, 250, 500, 1000];

/**
 * Wallet top-up via PayFast (Stitch "Wallet Top-Up"). Hidden behind the admin
 * on/off switch (settings.walletTopUpEnabled), which stays off until Martin confirms.
 * In development the form can still be previewed.
 */
export default function WalletTopUpPage() {
  usePageTitle('Top up wallet');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data, loading } = useAsync(() => getWallet(), []);
  const [amount, setAmount] = useState(250);
  const [custom, setCustom] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(false);
  const value = custom ? Number(custom) : amount;
  const max = data ? data.maxBalance - data.balance : 0;
  const invalid = !(value >= 50) || value > max;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // TODO: Replace with real API: server returns a PayFast redirect; balance updates after the ITN.
      await topUpWallet(value, { force: preview });
      toast(`${formatRand(value)} added to your wallet.`);
      navigate('/account/wallet');
    } catch (err) {
      toast(err.message, { tone: 'error' });
      setSubmitting(false);
    }
  };

  if (loading || !data) return <AccountPage title="Top up wallet"><Skeleton className="h-64" /></AccountPage>;

  if (!data.topUpEnabled && !preview) {
    return (
      <AccountPage crumbs={[{ label: 'Wallet', to: '/account/wallet' }, { label: 'Top up' }]} title="Top up wallet">
        <EmptyState icon="account_balance_wallet" title="Wallet top-ups are coming soon" action={<Button to="/account/wallet">Back to wallet</Button>}>
          For now your wallet holds refund credit, which you can spend at checkout.
        </EmptyState>
        {import.meta.env.DEV && (
          <p className="text-center"><button type="button" onClick={() => setPreview(true)} className="font-label text-label text-primary underline decoration-dotted">Developer: preview the top-up screen</button></p>
        )}
      </AccountPage>
    );
  }

  return (
    <AccountPage crumbs={[{ label: 'Wallet', to: '/account/wallet' }, { label: 'Top up' }]} title="Top up your wallet" description="Add money with PayFast and spend it across every Martify vendor.">
      <form onSubmit={submit} noValidate className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-lg items-start">
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
          <fieldset>
            <legend className="font-navigation text-navigation text-on-surface mb-sm">Choose an amount</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm">
              {PRESETS.map((p) => (
                <label key={p} className={cx('rounded-md border py-md text-center font-title text-body-medium tabular-nums cursor-pointer transition-colors duration-state-change', !custom && amount === p ? 'border-primary bg-primary text-on-primary' : 'border-border hover:border-primary')}>
                  <input type="radio" name="amount" className="sr-only" checked={!custom && amount === p} onChange={() => { setAmount(p); setCustom(''); }} />
                  {formatRand(p).replace('.00', '')}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Or enter an amount" inputMode="decimal" icon="payments" placeholder="R50 minimum" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ''))} error={custom && invalid ? (value > max ? `You can add up to ${formatRand(max)}.` : 'The minimum is R50.') : undefined} />
          <div className="flex items-start gap-md rounded-md border border-primary bg-muted p-lg">
            <Icon name="lock" className="text-title-md text-primary mt-[2px]" />
            <p className="font-body text-body-sm text-on-surface">You'll pay on PayFast by card, Instant EFT or Capitec Pay. Top-ups can't be refunded or transferred.</p>
          </div>
        </section>
        <aside className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md lg:sticky lg:top-[148px]">
          <h2 className="font-title text-title-md text-on-surface">Summary</h2>
          <dl className="space-y-xs font-body text-body-sm">
            <div className="flex justify-between"><dt className="text-logo-slate">Current balance</dt><dd className="tabular-nums">{formatRand(data.balance)}</dd></div>
            <div className="flex justify-between"><dt className="text-logo-slate">Top-up</dt><dd className="tabular-nums">+{formatRand(value || 0)}</dd></div>
            <div className="flex justify-between pt-xs border-t border-border font-title text-body-medium"><dt>New balance</dt><dd className="tabular-nums">{formatRand(data.balance + (value || 0))}</dd></div>
          </dl>
          <Button type="submit" block icon="lock" loading={submitting} disabled={invalid}>Pay {formatRand(value || 0)}</Button>
          <p className="font-label text-label text-logo-slate">Maximum wallet balance {formatRand(data.maxBalance)}.</p>
        </aside>
      </form>
    </AccountPage>
  );
}
