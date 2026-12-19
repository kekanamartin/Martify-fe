import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../portal/PortalPage';
import DataTable from '../portal/DataTable';
import StatusBadge from '../portal/StatusBadge';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Modal from '../ui/Modal';
import { addRosterMember, getRoster, setRosterStatus } from '../../services/opsApi';

/** Staff roster for one ops location. New staff get an email invite and set up their own sign-in. */
export default function RosterView({ location, title, description, roles, addLabel }) {
  const { data, reload } = useAsync(() => getRoster(location), [location]);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (await run('add', () => addRosterMember(location, form), `${form.name} invited. They get an email to set up their sign-in.`)) { setForm(null); reload(); }
  };
  const columns = [
    { key: 'name', header: 'Name', render: (m) => <span className="text-on-surface">{m.name}</span> },
    { key: 'role', header: 'Role', render: (m) => <div><p>{m.role}</p><p className="font-label text-label text-logo-slate">{m.zone}</p></div> },
    { key: 'shift', header: 'Shift', render: (m) => <span className="tabular-nums">{m.shift}</span> },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (m) => !/Manager|Operator/.test(m.role) && (
      <Button size="sm" variant="ghost" loading={busy === m.id} onClick={async () => { if (await run(m.id, () => setRosterStatus(location, m.id, m.status === 'Disabled' ? 'Active' : 'Disabled'), m.status === 'Disabled' ? 'Access restored.' : 'Access removed. They are signed out.')) reload(); }}>
        {m.status === 'Disabled' ? 'Restore access' : 'Remove access'}
      </Button>
    ) },
  ];

  return (
    <PortalPage title={title} description={description} actions={<Button icon="person_add" onClick={() => setForm({ name: '', role: roles[0], zone: '', shift: '' })}>{addLabel}</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={!data} minWidth={640} searchText={(m) => `${m.name} ${m.role}`} searchPlaceholder="Name or role" />
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={addLabel} size="sm">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <Field as="select" label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((r) => <option key={r}>{r}</option>)}</Field>
            <Field label="Zone or station (optional)" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
            <Field label="Shift (optional)" placeholder="07:00–16:00" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'add'}>Send invite</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}

RosterView.propTypes = {
  location: PropTypes.oneOf(['warehouse', 'dc', 'retail']).isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  roles: PropTypes.arrayOf(PropTypes.string).isRequired,
  addLabel: PropTypes.string.isRequired,
};
