import { useState } from 'react';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import { useCart } from '../../context/CartContext';
import { applyCoupon } from '../../services/apiStubs';
import { formatRand } from '../../utils/format';

/** Coupon code entry. Validation (minimum spend, expiry, vendor-funded codes) runs in the stub. */
export default function CouponForm() {
  const { lines, coupon, setCoupon, totals } = useCart();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    try {
      setCoupon(await applyCoupon(code, lines));
      setCode('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (coupon) {
    return (
      <div className="flex items-center justify-between gap-md rounded-md bg-muted px-lg py-sm animate-fade-in">
        <p className="flex items-center gap-sm font-body text-body-sm text-on-surface">
          <Icon name="sell" className="text-title-md text-primary" />
          <span><strong className="font-medium">{coupon.code}</strong> · {totals.discount > 0 ? `-${formatRand(totals.discount)}` : coupon.label}</span>
        </p>
        <button type="button" onClick={() => setCoupon(null)} className="font-label text-label text-primary underline decoration-dotted">Remove</button>
      </div>
    );
  }

  return (
    // A div, not a <form>: this sits inside the checkout form, and forms can't be nested.
    <div role="group" aria-label="Coupon">
      <label htmlFor="coupon" className="sr-only">Coupon code</label>
      <div className="flex gap-sm">
        <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} placeholder="Coupon code" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? 'coupon-err' : 'coupon-hint'} className="flex-1 min-w-0 rounded-xl border border-border bg-surface px-lg py-sm font-body text-body-sm uppercase placeholder:normal-case focus:border-primary focus:ring-0" />
        <Button variant="secondary" size="sm" loading={loading} onClick={submit}>Apply</Button>
      </div>
      {error ? (
        <p id="coupon-err" role="alert" className="mt-xs font-label text-label text-error">{error}</p>
      ) : (
        <p id="coupon-hint" className="mt-xs font-label text-label text-logo-slate">Try WELCOME10 or MARTIFY150 (demo codes).</p>
      )}
    </div>
  );
}
