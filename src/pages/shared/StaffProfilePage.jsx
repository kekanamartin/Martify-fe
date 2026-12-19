import { useEffect, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import PasswordField from '../../components/ui/PasswordField';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import { changeStaffPassword, getStaffProfile, setStaffTwoFactor, updateStaffProfile } from '../../services/opsApi';
import { formatDate } from '../../utils/format';

function Card({ title, children }) {
  return <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg"><h2 className="font-title text-title-md text-on-surface">{title}</h2>{children}</section>;
}

/** Staff profile & security (Stitch "Profile & Security"), shared by every ops portal. */
export default function StaffProfilePage() {
  usePageTitle('Profile & Security');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [twoFa, setTwoFa] = useState(null);
  const [run, busy] = useAction();
  useEffect(() => { getStaffProfile().then((p) => { setProfile(p); setForm({ name: p.name, phone: p.phone }); }); }, []);

  if (!profile) return <PortalPage title="Profile & security"><Skeleton className="h-96" /></PortalPage>;

  const changePw = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) { setPwError('The new passwords don’t match.'); return; }
    setPwError('');
    if (await run('pw', () => changeStaffPassword(pw), 'Password changed. Other devices are signed out.')) { setPw({ current: '', next: '', confirm: '' }); setProfile((p) => ({ ...p, lastPasswordChange: new Date().toISOString().slice(0, 10) })); }
  };

  return (
    <PortalPage title="Profile & security" description={`${profile.role} · ${profile.email}`} width="max-w-5xl">
      <Card title="Your details">
        <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); const p = await run('prof', () => updateStaffProfile(form), 'Profile saved.'); if (p) setProfile(p); }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Field type="tel" label="Mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Field label="Work email" value={profile.email} disabled hint="Ask your manager to change it." />
          </div>
          <Button type="submit" loading={busy === 'prof'}>Save</Button>
        </form>
      </Card>
      <Card title="Password">
        <form noValidate className="space-y-lg" onSubmit={changePw}>
          <p className="font-body text-body-sm text-logo-slate">Last changed {formatDate(profile.lastPasswordChange)}.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
            <PasswordField label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
            <PasswordField label="New password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" hint="10+ characters, letters and numbers" />
            <PasswordField label="Repeat new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" error={pwError} />
          </div>
          <Button type="submit" loading={busy === 'pw'}>Change password</Button>
        </form>
      </Card>
      <Card title="Two-factor sign-in">
        <div className="flex flex-wrap items-center gap-sm">
          <Badge tone={profile.twoFactor ? 'success' : 'outline'}>{profile.twoFactor ? 'On' : 'Off'}</Badge>
          <p className="font-body text-body-sm text-logo-slate flex-1">A code from an authenticator app is asked for at every sign-in. Required for admins.</p>
        </div>
        {profile.twoFactor ? (
          <Button variant="secondary" loading={busy === '2fa'} onClick={async () => { const p = await run('2fa', () => setStaffTwoFactor(false), 'Two-factor sign-in turned off.'); if (p) setProfile(p); }}>Turn off</Button>
        ) : twoFa === null ? (
          <Button onClick={() => setTwoFa('')}>Set up</Button>
        ) : (
          <form noValidate className="space-y-md" onSubmit={async (e) => { e.preventDefault(); const p = await run('2fa', () => setStaffTwoFactor(true, twoFa), 'Two-factor sign-in is on.'); if (p) { setProfile(p); setTwoFa(null); } }}>
            <ol className="list-decimal pl-lg font-body text-body-sm space-y-xs">
              <li>Open an authenticator app (Google Authenticator, Microsoft Authenticator or similar).</li>
              <li>Add an account with this setup key: <code className="rounded bg-muted px-xs">MTFX 7Q2K 4LPA 9WNE</code> <span className="text-logo-slate">(mock key)</span></li>
              <li>Enter the 6-digit code it shows.</li>
            </ol>
            <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={twoFa} onChange={(e) => setTwoFa(e.target.value.replace(/\D/g, '').slice(0, 6))} className="sm:w-48" />
            <div className="flex gap-sm"><Button variant="ghost" onClick={() => setTwoFa(null)}>Cancel</Button><Button type="submit" loading={busy === '2fa'}>Turn on</Button></div>
          </form>
        )}
      </Card>
    </PortalPage>
  );
}
