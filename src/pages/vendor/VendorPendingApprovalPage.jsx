import { useEffect, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorProfile } from '../../services/vendorApi';
import { useAuth } from '../../context/AuthContext';
import { cx, formatDateTime } from '../../utils/format';

/** The application saved by the registration page in this tab (shown while signed out). */
function readApplication() {
  try {
    return JSON.parse(sessionStorage.getItem('mf.vendorApplication')) ?? null;
  } catch {
    return null;
  }
}

/**
 * Vendor application status (Stitch "Vendor Pending Approval"). Reads the live
 * status from GET /vendor/me: pending, approved, rejected (with the reason) or suspended.
 */
export default function VendorPendingApprovalPage() {
  usePageTitle('Application status');
  const { user, ready, refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const saved = readApplication();

  useEffect(() => {
    if (!ready) return;
    if (!user?.vendor) {
      setProfile(false);
      return;
    }
    getVendorProfile()
      .then((p) => {
        setProfile(p);
        setError('');
        if (p.statusCode !== user.vendor.status) refresh();
      })
      .catch((err) => setError(err.message));
  }, [ready, user, refresh]);

  // Wait for the live profile of a signed-in vendor (a stale "false" from before sign-in must not show).
  if (!ready || (user?.vendor && !profile && !error)) {
    return <div className="max-w-xl w-full mx-auto px-lg py-2xl"><Skeleton className="h-96" /></div>;
  }

  // Store name and reference always come from real data: the live profile, else the signed-in
  // user's vendor record, else the application just submitted in this tab.
  const fromUser = user?.vendor ? { applicationId: user.vendor.applicationRef, storeName: user.vendor.name, submittedAt: null } : null;
  const app = profile || fromUser || saved;
  if (!app) {
    return (
      <div className="max-w-xl w-full mx-auto px-lg sm:px-xl py-2xl space-y-xl text-center">
        <span className="mx-auto w-16 h-16 rounded-full bg-muted inline-flex items-center justify-center"><Icon name="storefront" className="text-hero-display-mobile text-primary" /></span>
        <div>
          <h1 className="font-display text-hero-display-mobile md:text-section-display text-on-surface mb-xs">Check your application</h1>
          <p className="font-body text-body text-logo-slate">Sign in with your seller account to see your store name, reference and application status.</p>
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-sm">
          <Button to="/login" state={{ from: '/vendor/pending' }}>Sign in</Button>
          <Button variant="secondary" to="/vendor/register">Apply to sell</Button>
        </div>
      </div>
    );
  }
  const status = profile?.statusCode ?? user?.vendor?.status ?? 'PENDING';
  const docsDone = profile ? profile.documents.length > 0 && profile.documents.every((d) => d.statusCode === 'APPROVED') : false;
  const steps = [
    { title: 'Application submitted', text: app.submittedAt ? formatDateTime(app.submittedAt) : 'Received', done: true },
    { title: 'Documents checked', text: 'Martify checks your CIPC, ID, address and bank documents.', done: docsDone || status === 'APPROVED', current: status === 'PENDING' && !docsDone },
    { title: 'Bank account verified', text: 'Needed before your first payout.', done: Boolean(profile?.bank?.verified) },
    { title: 'Store approved', text: status === 'APPROVED' ? 'You can now list products.' : "We'll email you to start listing products.", done: status === 'APPROVED' },
  ];

  const heading = { PENDING: 'Application received', APPROVED: 'Your store is approved', REJECTED: 'Application not approved', SUSPENDED: 'Store suspended' }[status];
  const icon = { PENDING: 'hourglass_top', APPROVED: 'verified', REJECTED: 'cancel', SUSPENDED: 'block' }[status];

  return (
    <div className="max-w-xl w-full mx-auto px-lg sm:px-xl py-2xl space-y-xl text-center">
      <span className="mx-auto w-16 h-16 rounded-full bg-muted inline-flex items-center justify-center animate-scale-in">
        <Icon name={icon} className={cx('text-hero-display-mobile', status === 'REJECTED' || status === 'SUSPENDED' ? 'text-error' : 'text-primary')} />
      </span>
      <div>
        <h1 className="font-display text-hero-display-mobile md:text-section-display text-on-surface mb-xs">{heading}</h1>
        <p className="font-body text-body text-logo-slate">
          {status === 'PENDING' && <>Thanks, {app.storeName}. Your reference is <strong className="text-on-surface tabular-nums">{app.applicationId}</strong>. We&apos;ll email you when there&apos;s an update or if we need anything else.</>}
          {status === 'APPROVED' && <>Welcome to Martify, {app.storeName}. Add your first products in Vendor Central.</>}
          {(status === 'REJECTED' || status === 'SUSPENDED') && <>Reason: {profile?.statusReason ?? 'not given'}. Update your details in your business profile or email sellers@martify.co.za.</>}
        </p>
        {error && <p role="alert" className="mt-sm font-body text-body-sm text-error">{error}</p>}
      </div>
      <ol className="text-left bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        {steps.map((s, i) => (
          <li key={s.title} className="stagger-item flex gap-md" style={{ '--i': i }} aria-current={s.current ? 'step' : undefined}>
            <span className={cx('w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0', s.done ? 'bg-primary text-on-primary' : s.current ? 'border-2 border-primary text-primary' : 'bg-muted text-logo-slate')}>
              <Icon name={s.done ? 'check' : s.current ? 'more_horiz' : 'radio_button_unchecked'} className="text-body" />
            </span>
            <div>
              <p className={cx('font-body text-body-medium', s.done || s.current ? 'text-on-surface' : 'text-logo-slate')}>{s.title}</p>
              <p className="font-body text-body-sm text-logo-slate">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-col sm:flex-row justify-center gap-sm">
        {status === 'APPROVED' ? <Button to="/vendor" icon="storefront">Open Vendor Central</Button> : <Button to="/">Back to Martify</Button>}
        {user?.vendor && status !== 'APPROVED' && <Button variant="secondary" to="/vendor/profile">Business profile and documents</Button>}
        {!user && <Button variant="secondary" to="/login">Sign in</Button>}
      </div>
    </div>
  );
}
