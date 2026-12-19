import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Icon from '../../components/ui/Icon';
import { requestPasswordReset, resetPassword } from '../../services/apiStubs';
import { useToast } from '../../context/ToastContext';

/**
 * Forgot password (Stitch "Forgot Password"): ask for a code by email, then enter the
 * code with a new password. Signing in elsewhere stops working after a reset.
 */
export default function ForgotPasswordPage() {
  usePageTitle('Reset password');
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const request = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErrors({ email: 'Enter the email address on your account.' });
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
      setErrors({});
    } catch (err) {
      setErrors({ email: err.message });
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    const err = {};
    if (!/^\d{6}$/.test(code)) err.code = 'Enter the 6-digit code from the email.';
    if (password.length < 8 || !/\d/.test(password) || !/[A-Za-z]/.test(password)) err.password = 'Use 8+ characters with at least one letter and one number.';
    setErrors(err);
    if (Object.keys(err).length) return;
    setLoading(true);
    try {
      await resetPassword(email, code, password);
      toast('Password changed. Sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (ex) {
      setErrors({ ...ex.fields, form: ex.message });
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="w-full max-w-md bg-surface border border-border rounded-lg p-xl sm:p-2xl lg:p-3xl">
        {sent ? (
          <form onSubmit={reset} noValidate className="space-y-lg animate-scale-in">
            <div className="text-center">
              <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-muted text-primary mb-lg"><Icon name="mark_email_read" className="text-section-display" /></span>
              <h1 className="font-display text-section-display text-on-surface mb-sm">Check your email</h1>
              <p className="font-body text-body-sm text-logo-slate">If an account exists for <strong className="text-on-surface">{email}</strong>, we sent a 6-digit code. It expires in 10 minutes.</p>
            </div>
            <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} error={errors.code} inputClassName="tracking-[0.4em] text-center tabular-nums" />
            <PasswordField label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
            {errors.form && <p role="alert" className="font-body text-body-sm text-error">{errors.form}</p>}
            <Button type="submit" block size="lg" loading={loading}>Change password</Button>
            <button type="button" onClick={() => { setSent(false); setCode(''); }} className="w-full min-h-[44px] font-body text-body-sm text-primary underline decoration-dotted">Use a different email or send a new code</button>
          </form>
        ) : (
          <form onSubmit={request} noValidate className="space-y-lg animate-rise-in">
            <div>
              <h1 className="font-display text-section-display text-on-surface mb-xs">Forgot your password?</h1>
              <p className="font-body text-body-sm text-logo-slate">Enter your email and we&apos;ll send you a code to choose a new password.</p>
            </div>
            <Field label="Email address" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }} error={errors.email} required />
            <Button type="submit" block size="lg" loading={loading}>Send code</Button>
            <p className="text-center font-body text-body-sm"><Link to="/login" className="text-primary hover:underline">Back to sign in</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}
