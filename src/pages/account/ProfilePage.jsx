import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Switch from '../../components/ui/Switch';
import { changePassword, getPreferences, requestAccountDeletion, requestDataExport, savePreferences, updateProfile } from '../../services/accountApi';
import { retailPoints } from '../../data/mockRetailPoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

const card = 'bg-surface border border-border rounded-md p-lg sm:p-xl';

/** Profile & preferences (Stitch "Profile"), plus POPIA data download and account deletion. */
export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: user.firstName, lastName: user.lastName, email: user.email, mobile: user.mobile, dateOfBirth: user.dateOfBirth ?? '', preferredRetailPointId: user.preferredRetailPointId ?? '' });
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', error: '', saving: false });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => { getPreferences().then(setPrefs); }, []);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = Object.keys(form).some((k) => (user[k] ?? '') !== form[k]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile(form);
      setUser({ ...user, ...updated });
      toast(updated.emailVerified ? 'Profile saved.' : 'Profile saved. Check your inbox to verify your new email address.');
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const togglePref = async (key, value) => {
    setPrefs((p) => ({ ...p, [key]: value }));
    await savePreferences({ [key]: value });
    toast('Preferences updated.');
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    setPw((p) => ({ ...p, saving: true, error: '' }));
    try {
      await changePassword(pw);
      setPwOpen(false);
      setPw({ current: '', next: '', error: '', saving: false });
      toast('Password changed. Other devices have been signed out.');
    } catch (err) {
      setPw((p) => ({ ...p, saving: false, error: err.message }));
    }
  };

  const exportData = async () => {
    setExporting(true);
    const res = await requestDataExport();
    setExporting(false);
    toast(`We're preparing your data. A download link will be emailed to ${res.deliveredTo}.`);
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await requestAccountDeletion({ confirm: confirmText });
      toast(`Your account will be deleted on ${formatDate(res.scheduledFor)}. Sign in before then to cancel.`, { tone: 'info' });
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      toast(err.message, { tone: 'error' });
      setDeleting(false);
    }
  };

  return (
    <AccountPage title="Profile & preferences" description="Your personal details, preferred Retail Point, security and privacy.">
      <form onSubmit={save} noValidate className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-lg">Personal information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
          <Field label="First name" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} required />
          <Field label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} required />
          <Field label={<span className="inline-flex items-center gap-sm">Email address {user.emailVerified !== false && <Badge tone="success" size="sm">Verified</Badge>}</span>} type="email" autoComplete="email" value={form.email} onChange={set('email')} hint={form.email !== user.email ? 'You will need to verify the new address.' : undefined} required />
          <Field label={<span className="inline-flex items-center gap-sm">Mobile number {user.mobileVerified && <Badge tone="success" size="sm">Verified</Badge>}</span>} type="tel" autoComplete="tel" value={form.mobile} onChange={set('mobile')} hint="Used for collection PINs and sign-in codes." />
          <Field label="Date of birth (optional)" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
          <Field as="select" label="Preferred Retail Point" value={form.preferredRetailPointId} onChange={set('preferredRetailPointId')}>
            <option value="">No preference</option>
            {retailPoints.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.area})</option>)}
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-md mt-xl pt-lg border-t border-border">
          <p className="font-label text-label text-logo-slate">Member since {formatDate(user.memberSince, { month: 'long', year: 'numeric' })} · Customer ID {user.id}</p>
          <Button type="submit" loading={saving} disabled={!dirty}>Save changes</Button>
        </div>
      </form>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Password &amp; security</h2>
        <p className="font-body text-body-sm text-logo-slate mb-lg">Sign-in codes are sent by SMS to your verified mobile number.</p>
        <Button variant="secondary" icon="lock_reset" onClick={() => setPwOpen(true)}>Change password</Button>
      </section>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Communication preferences</h2>
        <p className="font-body text-body-sm text-logo-slate">Order updates come by email; collection PINs and sign-in codes always come by SMS.</p>
        <div className="divide-y divide-border">
          {prefs ? (
            <>
              <Switch label="Collection SMS alerts" description="Required to collect from a Retail Point." checked={prefs.smsCollection} onChange={() => {}} disabled />
              <Switch label="Order update emails" description="Dispatch, delivery and return updates." checked={prefs.emailOrderUpdates} onChange={(v) => togglePref('emailOrderUpdates', v)} />
              <Switch label="Wishlist price drops" checked={prefs.priceDrops} onChange={(v) => togglePref('priceDrops', v)} />
              <Switch label="Weekly One Day Only digest" checked={prefs.oneDayOnlyDigest} onChange={(v) => togglePref('oneDayOnlyDigest', v)} />
              <Switch label="Marketing emails" description="Deals and new vendors. You can opt out any time." checked={prefs.marketing} onChange={(v) => togglePref('marketing', v)} />
            </>
          ) : (
            <p className="py-md font-body text-body-sm text-logo-slate">Loading…</p>
          )}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-title text-title-md text-on-surface mb-xs">Your data (POPIA)</h2>
        <p className="font-body text-body-sm text-logo-slate mb-lg">Download a copy of everything we hold about you, or delete your account. Order and payment records are kept for 5 years as the law requires, with your personal details removed.</p>
        <div className="flex flex-wrap gap-sm">
          <Button variant="secondary" icon="download" loading={exporting} onClick={exportData}>Download my data</Button>
          <Button variant="danger" icon="delete_forever" onClick={() => setDeleteOpen(true)}>Delete my account</Button>
        </div>
      </section>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password" size="sm">
        <form onSubmit={submitPassword} noValidate className="space-y-lg">
          <PasswordField label="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <PasswordField label="New password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} hint="At least 8 characters." />
          {pw.error && <p role="alert" className="font-body text-body-sm text-error">{pw.error}</p>}
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pw.saving}>Update password</Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete your account?" size="sm">
        <div className="space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">
            Your profile, addresses, wishlist and reviews will be deleted after 7 days. Spend any wallet credit first: wallet deposits can't be refunded or transferred. Order and tax records are kept for 5 years without your personal details.
          </p>
          <Field label="Type DELETE to confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Keep my account</Button>
            <Button variant="danger" loading={deleting} disabled={confirmText !== 'DELETE'} onClick={deleteAccount}>Delete account</Button>
          </div>
        </div>
      </Modal>
    </AccountPage>
  );
}
