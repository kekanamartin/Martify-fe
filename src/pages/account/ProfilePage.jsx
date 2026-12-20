import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import PasswordField from '../../components/ui/PasswordField';
import Switch from '../../components/ui/Switch';
import { http } from '../../services/http';
import { shopApi } from '../../services/shopApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRand } from '../../utils/format';

const card = 'bg-surface border border-border rounded-md p-lg sm:p-xl';

/** Profile (saved through the API), password change, and POPIA data download or account deletion. */
export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, setUser, refresh } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ firstName: user.firstName, lastName: user.lastName, mobile: user.mobile ?? '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', error: '', saving: false });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [ackWallet, setAckWallet] = useState(false);
  const [exporting, setExporting] = useState(false);
  const request = useAsync(() => shopApi.deleteRequest(), []);
  const walletLeft = Number(request.data?.wallet?.available ?? 0);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = form.firstName !== user.firstName || form.lastName !== user.lastName || (form.mobile ?? '') !== (user.mobile ?? '');

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await http.put('/account/profile', { firstName: form.firstName, lastName: form.lastName, mobile: form.mobile });
      setUser(res.user);
      toast('Profile saved.');
    } catch (err) {
      setErrors(err.fields ?? {});
      toast(err.message, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const toggleMarketing = async (value) => {
    try {
      const res = await http.put('/account/profile', { firstName: user.firstName, lastName: user.lastName, mobile: user.mobile ?? '', marketingConsent: value });
      setUser(res.user);
      toast(value ? 'You will get marketing emails.' : 'Marketing emails are off.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    setPw((p) => ({ ...p, saving: true, error: '' }));
    try {
      await http.post('/auth/password/change', { current: pw.current, next: pw.next });
      setPwOpen(false);
      setPw({ current: '', next: '', error: '', saving: false });
      toast('Password changed.');
      refresh();
    } catch (err) {
      setPw((p) => ({ ...p, saving: false, error: err.fields?.next ?? err.fields?.current ?? err.message }));
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      await shopApi.exportMyData();
      toast('Your data was downloaded.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const requestDeletion = async (e) => {
    e.preventDefault();
    setDeleting(true);
    setDeleteError('');
    try {
      await shopApi.requestDeletion({ password: deletePassword, acknowledgeWallet: ackWallet });
      toast('Deletion requested. You can cancel it on this page until it is processed.', { tone: 'info' });
      setDeleteOpen(false);
      setDeletePassword('');
      setAckWallet(false);
      request.reload();
    } catch (err) {
      setDeleteError(err.fields?.password ?? err.message);
    } finally {
      setDeleting(false);
    }
  };

  const cancelDeletion = async () => {
    try {
      await shopApi.cancelDeletion();
      toast('Deletion request cancelled.');
      request.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  };

  const pending = request.data?.request?.status === 'PENDING' ? request.data.request : null;

  return (
    <AccountPage title="Profile" description="Your personal details, security and privacy.">
      <form onSubmit={save} noValidate className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-lg">Personal information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
          <Field label="First name" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} required />
          <Field label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} required />
          <Field label={<span className="inline-flex items-center gap-sm">Email address {user.emailVerified && <Badge tone="success" size="sm">Verified</Badge>}</span>} type="email" value={user.email} readOnly hint="Contact support to change your email address." />
          <Field label={<span className="inline-flex items-center gap-sm">Mobile number {user.mobileVerified && <Badge tone="success" size="sm">Verified</Badge>}</span>} type="tel" autoComplete="tel" value={form.mobile} onChange={set('mobile')} error={errors.mobile} hint="Used for sign-in codes and collection messages." />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-md mt-xl pt-lg border-t border-border">
          <p className="font-label text-label text-logo-slate">Member since {formatDate(user.memberSince, { month: 'long', year: 'numeric' })}</p>
          <Button type="submit" loading={saving} disabled={!dirty}>Save changes</Button>
        </div>
      </form>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Password &amp; security</h2>
        <Button variant="secondary" icon="lock_reset" onClick={() => setPwOpen(true)}>Change password</Button>
      </section>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Communication</h2>
        <p className="font-body text-body-sm text-logo-slate">Order, payment and support messages are always sent because they are part of your order.</p>
        <Switch label="Marketing emails" description="Deals and new vendors. You can opt out at any time." checked={Boolean(user.marketingConsent)} onChange={toggleMarketing} />
      </section>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Your data (POPIA)</h2>
        <p className="font-body text-body-sm text-logo-slate mb-lg">Download a copy of everything we hold about you, or ask us to delete your account. Order, invoice and payment records are kept for the period the law requires, with your personal details removed.</p>
        {pending && (
          <p className="mb-lg rounded-md bg-muted px-lg py-md font-body text-body-sm text-on-surface">
            Deletion requested on {formatDate(pending.createdAt)}. It will be processed after {formatDate(pending.processAfter)}.{' '}
            <button type="button" onClick={cancelDeletion} className="text-primary underline">Cancel the request</button>
          </p>
        )}
        <div className="flex flex-wrap gap-sm">
          <Button variant="secondary" icon="download" loading={exporting} onClick={exportData}>Download my data</Button>
          {!pending && <Button variant="danger" icon="delete_forever" onClick={() => setDeleteOpen(true)}>Delete my account</Button>}
        </div>
      </section>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password" size="sm" padded={false}>
        <form onSubmit={submitPassword} noValidate className="p-xl space-y-lg">
          <PasswordField label="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <PasswordField label="New password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} hint="At least 8 characters." />
          {pw.error && <p role="alert" className="font-body text-body-sm text-error">{pw.error}</p>}
          <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button><Button type="submit" loading={pw.saving}>Update password</Button></div>
        </form>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete your account?" size="sm" padded={false}>
        <form onSubmit={requestDeletion} noValidate className="p-xl space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">Your account is deleted after a waiting period. Until then you can cancel the request here. Enter your password to confirm.</p>
          {walletLeft > 0 && (
            <label className="flex items-start gap-sm font-body text-body-sm text-on-surface">
              <input type="checkbox" className="mt-1" checked={ackWallet} onChange={(e) => setAckWallet(e.target.checked)} />
              <span>I understand that my {formatRand(walletLeft)} wallet credit cannot be paid out as cash and is lost when my account is deleted.</span>
            </label>
          )}
          <PasswordField label="Current password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
          {deleteError && <p role="alert" className="font-body text-body-sm text-error">{deleteError}</p>}
          <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setDeleteOpen(false)}>Keep my account</Button><Button type="submit" variant="danger" loading={deleting} disabled={!deletePassword || (walletLeft > 0 && !ackWallet)}>Request deletion</Button></div>
        </form>
      </Modal>
    </AccountPage>
  );
}
