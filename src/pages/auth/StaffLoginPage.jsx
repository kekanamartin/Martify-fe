import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import PasswordField from '../../components/ui/PasswordField';
import { useAuth } from '../../context/AuthContext';
import { homeFor } from '../../app/access';

/** Seeded test accounts (see backend/README.md). Shown in development builds only. */
const TEST_ACCOUNTS = [
  ['Super Admin', 'superadmin@martify.test'],
  ['Marketplace', 'marketplace.admin@martify.test'],
  ['Finance', 'finance.admin@martify.test'],
  ['Warehouse', 'warehouse.gp@martify.test'],
  ['DC', 'dc.gp@martify.test'],
  ['Retail Point', 'retailpoint.rosebank@martify.test'],
  ['Driver', 'driver@martify.test'],
];

/**
 * Staff sign-in with two-factor (Stitch "Staff Login with 2FA"). Step 1 checks the
 * password; step 2 takes the 6-digit code emailed to the staff member. Each person
 * lands in their own portal and only sees their own location.
 */
export default function StaffLoginPage() {
  usePageTitle('Staff Sign-in');
  const navigate = useNavigate();
  const { state } = useLocation();
  const { login, verifyTwoFactor } = useAuth();
  const [step, setStep] = useState(state?.challengeToken ? 'code' : 'password');
  const [challenge, setChallenge] = useState(state?.challengeToken ? { challengeToken: state.challengeToken, sentTo: state.sentTo } : null);
  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const attempt = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const signIn = (e) => {
    e.preventDefault();
    attempt(async () => {
      const r = await login({ email, password });
      if (!r.twoFactorRequired) {
        navigate(state?.from ?? homeFor(r), { replace: true });
        return;
      }
      setChallenge(r);
      setStep('code');
    });
  };

  const verify = (e) => {
    e.preventDefault();
    attempt(async () => {
      const u = await verifyTwoFactor(challenge.challengeToken, code);
      navigate(u.mustChangePassword ? '/staff/profile' : state?.from ?? homeFor(u), { replace: true });
    });
  };

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl sm:py-3xl">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-surface border border-border rounded-lg overflow-hidden animate-fade-in">
        <aside className="lg:col-span-5 bg-muted p-xl sm:p-2xl flex flex-col gap-xl border-b lg:border-b-0 lg:border-r border-border">
          <div>
            <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-secondary text-on-secondary font-label text-label mb-lg"><Icon name="admin_panel_settings" />Staff only</span>
            <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-sm">Martify staff sign-in</h1>
            <p className="font-body text-body-sm text-logo-slate">For Martify admins, warehouse and DC teams, Retail Point desks and delivery partners. Shopping or selling? Use the normal sign-in.</p>
          </div>
          <ul className="space-y-md font-body text-body-sm">
            <li className="flex gap-sm"><Icon name="password" className="text-primary shrink-0" />After your password, we email you a 6-digit code. It expires in 10 minutes.</li>
            <li className="flex gap-sm"><Icon name="history" className="text-primary shrink-0" />Sign-ins and every administrative action are recorded.</li>
          </ul>
        </aside>

        <section className="lg:col-span-7 p-xl sm:p-2xl">
          {step === 'password' ? (
            <form onSubmit={signIn} noValidate className="space-y-lg">
              <h2 className="font-title text-title-md">Step 1 of 2: password</h2>
              <Field type="email" label="Work email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
              <PasswordField label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
              <Button type="submit" size="lg" block loading={busy}>Continue</Button>
              <Button variant="ghost" size="sm" to="/forgot-password">Forgot your password?</Button>
              {import.meta.env.DEV && (
                <div className="rounded-md border border-dashed border-border p-md space-y-xs">
                  <p className="font-label text-label text-logo-slate">Seeded test accounts (development only). Password: Martify#Test2026. The code appears in the API console and at /api/v1/dev/outbox.</p>
                  <div className="flex flex-wrap gap-xs">
                    {TEST_ACCOUNTS.map(([l, e]) => (
                      <button key={e} type="button" onClick={() => { setEmail(e); setPassword('Martify#Test2026'); }} className="min-h-[32px] rounded-full border border-border px-sm py-[2px] font-label text-label hover:bg-muted">{l}</button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={verify} noValidate className="space-y-lg">
              <h2 className="font-title text-title-md">Step 2 of 2: email code</h2>
              <p className="font-body text-body-sm text-logo-slate">Signing in as {email}. We emailed a 6-digit code to {challenge?.sentTo ?? 'your work email'}.</p>
              <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} autoFocus inputClassName="tracking-[0.4em] text-center tabular-nums" className="sm:w-60" />
              {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
              <div className="flex flex-wrap gap-sm">
                <Button variant="ghost" onClick={() => { setStep('password'); setCode(''); setError(''); }}>Back</Button>
                <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6}>Sign in</Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
