import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Icon from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { homeFor } from '../../app/access';

/** Customer and vendor sign in (Stitch "Login"). Staff accounts continue to the 2FA code step. */
export default function LoginPage() {
  usePageTitle('Sign in');
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login({ email: form.email, password: form.password });
      if (u.twoFactorRequired) {
        navigate('/staff/login', { state: { challengeToken: u.challengeToken, email: form.email, sentTo: u.sentTo, from: state?.from } });
        return;
      }
      toast(`Welcome back, ${u.firstName}.`);
      navigate(state?.from ?? homeFor(u), { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="w-full max-w-md space-y-xl animate-rise-in">
        <div className="bg-surface border border-border rounded-lg p-xl sm:p-2xl lg:p-3xl">
          <div className="mb-xl sm:mb-2xl">
            <h1 className="font-display text-section-display text-on-surface mb-xs">Welcome back</h1>
            <p className="font-body text-body-sm text-logo-slate">Sign in to view your orders, saved items and Retail Point collections.</p>
          </div>
          <form onSubmit={submit} noValidate className="space-y-lg">
            <Field label="Email address" type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <div>
              <PasswordField autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              <Link to="/forgot-password" className="inline-block mt-xs font-navigation text-navigation text-primary hover:underline">Forgot password?</Link>
            </div>
                        {error && <p role="alert" className="flex items-center gap-sm rounded-md bg-[#FDECEC] px-md py-sm font-body text-body-sm text-error animate-fade-in"><Icon name="error" className="text-title-md" />{error}</p>}
            <Button type="submit" block size="lg" iconRight="login" loading={loading}>Sign in</Button>
          </form>
        </div>
        <p className="text-center font-body text-body-sm text-logo-slate">
          New to Martify? <Link to="/register" className="text-primary font-medium hover:underline">Create an account</Link>
        </p>
        <p className="text-center font-label text-label text-logo-slate">
          Staff or vendor? <Link to="/staff/login" className="text-primary hover:underline">Staff sign in</Link> · <Link to="/sell-on-martify" className="text-primary hover:underline">Sell on Martify</Link>
        </p>
      </div>
    </main>
  );
}
