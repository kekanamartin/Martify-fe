import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Section from '../../components/ops/Section';
import { http } from '../../services/http';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { label } from '../../components/ops/status';

/** Staff profile: name, phone and password, saved through the real account API. */
export default function StaffProfilePage() {
  usePageTitle('Profile');
  const { user, setUser, refresh } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ firstName: user.firstName, lastName: user.lastName, mobile: user.mobile ?? '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', error: '', saving: false });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setErrors({});
    try {
      const res = await http.put('/account/profile', form);
      setUser(res.user);
      toast('Profile saved.');
    } catch (err) {
      setErrors(err.fields ?? {});
      toast(err.message, { tone: 'error' });
    } finally { setSaving(false); }
  };
  const changePassword = async (e) => {
    e.preventDefault();
    setPw((p) => ({ ...p, saving: true, error: '' }));
    try {
      await http.post('/auth/password/change', { current: pw.current, next: pw.next });
      setPw({ current: '', next: '', error: '', saving: false });
      toast('Password changed.');
      refresh();
    } catch (err) {
      setPw((p) => ({ ...p, saving: false, error: err.fields?.next ?? err.fields?.current ?? err.message }));
    }
  };
  return (
    <PortalPage title="Profile" description={`${user.email} · ${(user.roles ?? []).map((r) => label(r)).join(', ')}`} width="max-w-3xl">
      <Section title="Your details">
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-md" noValidate>
          <Field label="First name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
          <Field label="Last name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
          <Field label="Mobile number" value={form.mobile} onChange={set('mobile')} error={errors.mobile} className="sm:col-span-2" />
          <div className="sm:col-span-2"><Button type="submit" loading={saving}>Save</Button></div>
        </form>
      </Section>
      <Section title="Change password">
        <form onSubmit={changePassword} className="space-y-md max-w-md" noValidate>
          <PasswordField label="Current password" value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} autoComplete="current-password" />
          <PasswordField label="New password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} autoComplete="new-password" />
          {pw.error && <p role="alert" className="font-label text-label text-error">{pw.error}</p>}
          <Button type="submit" loading={pw.saving} disabled={!pw.current || !pw.next}>Change password</Button>
        </form>
      </Section>
    </PortalPage>
  );
}
