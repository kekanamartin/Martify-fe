import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { addLocation, getAdminRetailPoints, setLocationStatus } from '../../services/adminApi';
import { formatRand } from '../../utils/format';

/** Retail Points network (Stitch "Retail Points Network"). Pilot list is test data until Martin sends the real one. */
export default function AdminRetailPointsPage() {
  usePageTitle('Retail Points');
  const { data, loading, reload } = useAsync(() => getAdminRetailPoints(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const rp = data?.find((r) => r.id === openId);

  const columns = [
    { key: 'name', header: 'Retail Point', render: (r) => <div><p className="text-on-surface">{r.name}</p><p className="font-label text-label text-logo-slate">{r.id} · {r.area}</p></div> },
    { key: 'operator', header: 'Operator' },
    { key: 'activeParcels', header: 'Parcels held', align: 'right', render: (r) => `${r.activeParcels} / ${r.capacity}` },
    { key: 'overdue', header: 'Past hold date', align: 'right', render: (r) => (r.overdue ? <span className="text-error">{r.overdue}</span> : 0) },
    { key: 'collections30', header: 'Collections (30d)', align: 'right' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} size="sm" /> },
  ];

  const save = async (e) => {
    e.preventDefault();
    if (await run('add', () => addLocation('retail-point', form), 'Retail Point added. Invite the operator under Staff.')) { setForm(null); reload(); }
  };

  return (
    <PortalPage title="Retail Points" description={`${data?.length ?? '…'} branches in the Gauteng pilot. These are test locations until the real list arrives.`} actions={<Button icon="add" onClick={() => setForm({ name: '', area: '', city: 'Johannesburg', address: '', operator: '', capacity: '40', hours: '' })}>Add Retail Point</Button>}>
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(r) => setOpenId(r.id)} searchText={(r) => `${r.name} ${r.area} ${r.operator}`} searchPlaceholder="Name, area or operator"
        filters={[{ value: 'all', label: 'All' }, { value: 'Active', label: 'Active', test: (r) => r.status === 'Active' }, { value: 'other', label: 'Paused & onboarding', test: (r) => r.status !== 'Active' }, { value: 'full', label: 'Nearly full', test: (r) => r.activeParcels / r.capacity >= 0.8 }]} />
      <Drawer padded open={Boolean(rp)} onClose={() => setOpenId(null)} title={rp?.name ?? ''}
        footer={rp && <Button block variant={rp.status === 'Active' ? 'danger' : 'primary'} loading={busy === 's'} onClick={async () => { if (await run('s', () => setLocationStatus('retail-point', rp.id, rp.status === 'Active' ? 'Paused' : 'Active'), rp.status === 'Active' ? 'Paused: hidden at checkout. Parcels already there can still be collected.' : 'Retail Point is live at checkout.')) reload(); }}>{rp.status === 'Active' ? 'Pause new parcels' : 'Activate'}</Button>}>
        {rp && (
          <div className="space-y-lg">
            <StatusBadge status={rp.status} />
            <DetailList items={[['Address', rp.address], ['Hours', rp.hours], ['Operator', rp.operator], ['Capacity', `${rp.capacity} parcels`], ['Held now', rp.activeParcels], ['Past hold date', rp.overdue], ['Collections (30d)', rp.collections30], ['Returns (30d)', rp.returns30], ['Commission earned (30d)', formatRand((rp.collections30 + rp.returns30) * 10)]]} />
          </div>
        )}
      </Drawer>
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Add a Retail Point" size="md">
        {form && (
          <form onSubmit={save} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="Branch name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="sm:col-span-2" autoFocus />
            <Field label="Street address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="sm:col-span-2" />
            <Field label="Area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            <Field label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Field label="Operator name" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} />
            <Field label="Parcel capacity" inputMode="numeric" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            <Field label="Opening hours" placeholder="Mon–Sat 08:00–18:00" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="sm:col-span-2" />
            <div className="sm:col-span-2 flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'add'}>Add</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
