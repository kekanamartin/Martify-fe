import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Checkbox from '../../components/ui/Checkbox';
import Icon from '../../components/ui/Icon';
import { useAuth } from '../../context/AuthContext';
import { cx } from '../../utils/format';

const PERKS = [
  { icon: 'storefront', title: 'Retail Point collection', text: 'Collect parcels up to 20 kg at a Martify Retail Point near you with a one-time PIN.' },
  { icon: 'bolt', title: 'Early access to One Day Only', text: 'Get notified before daily flash deals go live.' },
  { icon: 'package_2', title: 'Every order in one place', text: 'Track each vendor shipment, request returns and download invoices.' },
];

/** Password strength, 0–4. */
function strength(pw) {
  return [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
}

/** Customer registration (Stitch "Register"). Email and mobile OTP follow on /verify. */
export default function RegisterPage() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', mobile: '', password: '', acceptTerms: false, marketing: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const score = strength(form.password);

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.firstName.trim()) err.firstName = 'Required.';
    if (!form.lastName.trim()) err.lastName = 'Required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email address.';
    if (!/^(\+27|0)[6-8]\d{8}$/.test(form.mobile.replace(/\s/g, ''))) err.mobile = 'Enter a South African mobile number.';
    if (form.password.length < 8 || !/\d/.test(form.password) || !/[A-Za-z]/.test(form.password)) err.password = 'Use 8+ characters with at least one letter and one number.';
    if (!form.acceptTerms) err.acceptTerms = 'You need to accept the Terms and Privacy Policy.';
    setErrors(err);
    if (Object.keys(err).length) return;
    setLoading(true);
    try {
      await register({ firstName: form.firstName, lastName: form.lastName, email: form.email, mobile: form.mobile, password: form.password, acceptTerms: form.acceptTerms, marketingConsent: form.marketing });
      navigate('/verify', { state: { email: form.email, mobile: form.mobile } });
    } catch (ex) {
      setErrors({ ...ex.fields, form: ex.message });
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-lg sm:px-xl py-xl lg:py-3xl bg-muted">
      <div className="w-full max-w-5xl bg-surface border border-border rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-rise-in">
        {/* Left Editorial / Value Panel */}
        <aside className="lg:col-span-5 bg-secondary text-on-secondary p-xl sm:p-2xl lg:p-3xl">
          <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-muted text-on-muted font-label text-label mb-lg lg:mb-xl">
            <Icon name="verified" className="text-body-sm" />Martify member account
          </span>
          <h1 className="font-display text-hero-display-mobile sm:text-section-display mb-lg">One account for every vendor and Retail Point.</h1>
          <ul className="hidden sm:block space-y-lg">
            {PERKS.map((p) => (
              <li key={p.title} className="flex items-start gap-md">
                <Icon name={p.icon} className="text-title-md shrink-0 mt-xs" />
                <div>
                  <p className="font-body text-body-medium">{p.title}</p>
                  <p className="font-body text-body-sm text-border">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <form onSubmit={submit} noValidate className="lg:col-span-7 p-xl sm:p-2xl lg:p-3xl space-y-lg">
          <div>
            <h2 className="font-title text-title-md text-on-surface">Create your account</h2>
            <p className="font-body text-body-sm text-logo-slate">Already have one? <Link to="/login" className="text-primary hover:underline">Sign in</Link></p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="First name" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} required />
            <Field label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} required />
          </div>
          <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
          <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="082 555 0148" value={form.mobile} onChange={set('mobile')} error={errors.mobile} hint="We'll send a code to verify it." required />
          <div>
            <PasswordField autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} required />
            <div className="mt-sm flex gap-xs" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} className={cx('h-1 flex-1 rounded-full transition-colors duration-state-change', i < score ? (score >= 3 ? 'bg-success' : 'bg-tertiary') : 'bg-border')} />)}
            </div>
            <p className="sr-only" aria-live="polite">Password strength {score} of 4</p>
          </div>
          <div className="space-y-sm">
            <Checkbox label={<>I accept the <Link to="/terms" className="text-primary underline">Terms and Conditions</Link> and <Link to="/privacy" className="text-primary underline">Privacy Policy</Link> (POPIA).</>} checked={form.acceptTerms} onChange={set('acceptTerms')} />
            {errors.acceptTerms && <p className="font-label text-label text-error">{errors.acceptTerms}</p>}
            <Checkbox label="Send me deals and One Day Only alerts (optional)." checked={form.marketing} onChange={set('marketing')} />
          </div>
          {errors.form && <p role="alert" className="font-body text-body-sm text-error">{errors.form}</p>}
          <Button type="submit" block size="lg" loading={loading}>Create account</Button>
        </form>
      </div>
    </main>
  );
}
