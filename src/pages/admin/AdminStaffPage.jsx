import { useMemo, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { getLocations, getRoles, getStaff, inviteStaff, setRolePermissions, updateStaff } from '../../services/adminLive';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDateTime } from '../../utils/format';

const LABEL = { ACTIVE: 'Active', SUSPENDED: 'Suspended', DISABLED: 'Disabled' };
const LOCATION_FOR = { WAREHOUSE_MANAGER: ['warehouseId', 'warehouses', 'Warehouse'], DC_MANAGER: ['dcId', 'dcs', 'Distribution centre'], RETAIL_POINT_OPERATOR: ['retailPointId', 'retailPoints', 'Retail Point'] };

/**
 * Staff and role permissions (Stitch "Staff & Role Permissions") for the nine roles.
 * Staff always sign in with an emailed 6-digit code. Location staff only see their own location.
 */
export default function AdminStaffPage() {
  usePageTitle('Staff & Permissions');
  const { user } = useAuth();
  const canManage = can(user, ['staff.manage']);
  const staff = useAsync(() => getStaff(), []);
  const roles = useAsync(() => getRoles(), []);
  const locations = useAsync(() => (canManage ? getLocations() : Promise.resolve(null)), [canManage]);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [editRole, setEditRole] = useState(null);
  const roleName = (key) => roles.data?.roles.find((r) => r.key === key)?.name ?? key;
  const modules = useMemo(() => [...new Set((roles.data?.permissions ?? []).map((p) => p.module))], [roles.data]);

  const invite = async (e) => {
    e.preventDefault();
    const loc = LOCATION_FOR[form.role];
    const body = { firstName: form.firstName, lastName: form.lastName, email: form.email, role: form.role, ...(form.mobile ? { mobile: form.mobile } : {}), ...(loc ? { assignment: { [loc[0]]: form.location } } : {}) };
    if (await run('inv', () => inviteStaff(body), `Account created. ${form.email} gets a temporary password by email.`)) {
      setForm(null);
      staff.reload();
    }
  };

  const savePermissions = async (e) => {
    e.preventDefault();
    if (await run('perm', () => setRolePermissions(editRole.key, editRole.permissions), `${editRole.name} permissions saved. They apply at once.`)) {
      setEditRole(null);
      roles.reload();
    }
  };

  const columns = [
    { key: 'name', header: 'Staff member', render: (s) => <div><p className="text-on-surface">{s.name}</p><p className="font-label text-label text-logo-slate">{s.email}</p></div> },
    { key: 'role', header: 'Role', sort: (s) => s.roleNames.join(), render: (s) => <div><p>{s.roleNames.join(', ')}</p>{s.assignment && <p className="font-label text-label text-logo-slate">{s.assignment.name} · {s.assignment.code}</p>}</div> },
    { key: 'twoFactor', header: '2FA', sort: false, render: () => <Badge tone="success" size="sm">Email code</Badge> },
    { key: 'lastLoginAt', header: 'Last sign-in', render: (s) => <span className="tabular-nums text-logo-slate">{s.lastLoginAt ? formatDateTime(s.lastLoginAt) : 'Never'}</span> },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={LABEL[s.status]} size="sm" /> },
    {
      key: 'act', header: '', sort: false,
      render: (s) => canManage && s.id !== user.id && (
        <Button size="sm" variant="ghost" loading={busy === s.id} onClick={async () => { if (await run(s.id, () => updateStaff(s.id, { status: s.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }), s.status === 'ACTIVE' ? 'Account disabled. They are signed out everywhere.' : 'Account enabled.')) staff.reload(); }}>
          {s.status === 'ACTIVE' ? 'Disable' : 'Enable'}
        </Button>
      ),
    },
  ];

  return (
    <PortalPage
      title="Staff & permissions"
      description="Every staff sign-in needs a code sent by email. Location staff only see their own warehouse, DC or branch."
      actions={canManage && <Button icon="person_add" onClick={() => setForm({ firstName: '', lastName: '', email: '', mobile: '', role: 'MARKETPLACE_ADMIN', location: '' })}>Add staff member</Button>}
    >
      <DataTable columns={columns} rows={staff.data?.items ?? []} loading={staff.loading} minWidth={820} searchText={(s) => `${s.name} ${s.email}`} searchPlaceholder="Name or email" />

      {roles.data && (
        <section className="bg-surface border border-border rounded-md overflow-x-auto">
          <h2 className="font-title text-title-md px-lg py-md border-b border-border">Permissions by role</h2>
          <table className="w-full min-w-[900px] text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>
                <th scope="col" className="px-md py-md font-normal">Role</th>
                {modules.map((m) => <th key={m} scope="col" className="px-sm py-md font-normal">{m}</th>)}
                <th scope="col" className="px-md py-md font-normal">Users</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {roles.data.roles.map((r) => (
                <tr key={r.key}>
                  <th scope="row" className="px-md py-sm font-normal text-on-surface"><p>{r.name}</p><p className="font-label text-label text-logo-slate">{r.description}</p></th>
                  {modules.map((m) => {
                    const inModule = roles.data.permissions.filter((p) => p.module === m);
                    const has = inModule.filter((p) => r.permissions.includes(p.key)).length;
                    return <td key={m} className="px-sm py-sm text-logo-slate tabular-nums">{has ? `${has}/${inModule.length}` : '—'}</td>;
                  })}
                  <td className="px-md py-sm tabular-nums">{r.users}</td>
                  <td className="px-md py-sm text-right">{canManage && r.key !== 'SUPER_ADMIN' && <Button size="sm" variant="ghost" onClick={() => setEditRole({ ...r })}>Edit</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Add a staff member" size="md">
        {form && roles.data && (
          <form onSubmit={invite} noValidate className="space-y-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <Field label="First name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} autoFocus />
              <Field label="Last name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <Field type="email" label="Work email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Field type="tel" label="Mobile (optional)" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            <Field as="select" label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, location: '' })}>
              {roles.data.assignable.map((k) => <option key={k} value={k}>{roleName(k)}</option>)}
            </Field>
            {LOCATION_FOR[form.role] && (
              <Field as="select" label={`Assigned ${LOCATION_FOR[form.role][2].toLowerCase()}`} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                <option value="">Choose</option>
                {(locations.data?.[LOCATION_FOR[form.role][1]] ?? []).map((l) => <option key={l.id} value={l.id}>{l.name} · {l.code}</option>)}
              </Field>
            )}
            <p className="font-body text-body-sm text-logo-slate">They receive a temporary password by email, must change it at first sign-in, and every sign-in needs an emailed code.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'inv'}>Create account</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(editRole)} onClose={() => setEditRole(null)} title={editRole ? `${editRole.name} permissions` : ''} size="lg">
        {editRole && (
          <form onSubmit={savePermissions} className="space-y-lg">
            {modules.map((m) => (
              <fieldset key={m} className="space-y-xs">
                <legend className="font-title text-body-medium text-on-surface mb-xs">{m}</legend>
                {roles.data.permissions.filter((p) => p.module === m).map((p) => (
                  <Checkbox
                    key={p.key}
                    label={p.description}
                    description={p.key}
                    checked={editRole.permissions.includes(p.key)}
                    onChange={(e) => setEditRole({ ...editRole, permissions: e.target.checked ? [...editRole.permissions, p.key] : editRole.permissions.filter((x) => x !== p.key) })}
                  />
                ))}
              </fieldset>
            ))}
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setEditRole(null)}>Cancel</Button><Button type="submit" loading={busy === 'perm'}>Save permissions</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
