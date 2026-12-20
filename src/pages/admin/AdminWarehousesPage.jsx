import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DetailList from '../../components/portal/DetailList';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { adminLogistics, wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';

/** Bins (storage locations) of one warehouse: list, add, switch off. */
function Bins({ warehouse, editable }) {
  const query = useAsync(() => wh.locations({ warehouseId: warehouse.id }), [warehouse.id]);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState('');
  const [run, busy] = useAction();
  const add = async (e) => {
    e.preventDefault();
    setErr('');
    if (!/^[A-Za-z0-9-]+$/.test(code.trim())) { setErr('Use letters, numbers and - only, for example A-01-02.'); return; }
    const ok = await run('add', () => wh.addLocation({ warehouseId: warehouse.id, code: code.trim(), ...(description ? { description } : {}) }), 'Bin added.');
    if (ok) { setCode(''); setDescription(''); query.reload(); }
  };
  return (
    <div className="space-y-md">
      <h3 className="font-title text-body-medium">Bins</h3>
      <AsyncState query={query}>
        {({ items }) => (items.length === 0 ? <p className="font-body text-body-sm text-logo-slate">No bins yet. Stock is put in a bin when it is received.</p> : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            {items.map((b) => (
              <li key={b.id} className="border border-border rounded-md px-md py-sm flex items-center justify-between gap-sm font-body text-body-sm">
                <span><span className="font-medium">{b.code}</span>{b.description && <span className="block text-logo-slate">{b.description}</span>}</span>
                {editable ? <Button size="sm" variant="ghost" loading={busy === b.id} onClick={async () => { if (await run(b.id, () => wh.updateLocation(b.id, { active: !b.active }), b.active ? 'Bin switched off.' : 'Bin switched on.')) query.reload(); }}>{b.active ? 'Switch off' : 'Switch on'}</Button> : <Badge tone={b.active ? 'success' : 'outline'} size="sm">{b.active ? 'On' : 'Off'}</Badge>}
              </li>
            ))}
          </ul>
        ))}
      </AsyncState>
      {editable && (
        <form onSubmit={add} className="flex flex-wrap items-end gap-md" noValidate>
          <Field label="New bin code" value={code} onChange={(e) => setCode(e.target.value)} error={err} placeholder="A-01-02" />
          <Field label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button type="submit" icon="add" loading={busy === 'add'}>Add bin</Button>
        </form>
      )}
    </div>
  );
}

/** Admin › Warehouses: the provincial warehouses, their staff and bins. Switch a warehouse on or off. */
export default function AdminWarehousesPage() {
  usePageTitle('Warehouses');
  const { user } = useAuth();
  const editable = can(user, ['logistics.manage']);
  const query = useAsync(() => adminLogistics.warehouses(), []);
  const [open, setOpen] = useState(null);
  const [run, busy] = useAction();
  const toggle = async (w) => {
    const ok = await run('t', () => adminLogistics.setWarehouseActive(w.id, !w.active), w.active ? 'Warehouse switched off.' : 'Warehouse switched on.');
    if (ok) { setOpen(null); query.reload(); }
  };
  return (
    <PortalPage title="Warehouses" description="The provincial warehouses. Assign staff under Staff & Permissions.">
      <AsyncState query={query}>
        {({ items }) => (
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
            {items.map((w) => (
              <li key={w.id}>
                <button type="button" onClick={() => setOpen(w)} className="w-full text-left bg-surface border border-border rounded-md p-lg space-y-md hover:border-primary transition-colors duration-state-change">
                  <span className="flex items-start justify-between gap-sm">
                    <span><span className="block font-label text-label text-logo-slate tabular-nums">{w.code}</span><span className="block font-title text-title-md text-on-surface">{w.name}</span><span className="block font-body text-body-sm text-logo-slate">{w.city}, {w.province}</span></span>
                    <Badge tone={w.active ? 'success' : 'outline'} size="sm">{w.active ? 'Active' : 'Switched off'}</Badge>
                  </span>
                  <span className="block font-body text-body-sm text-logo-slate">{w.managers.length ? `${w.managers.length} staff` : 'No staff assigned'} · {w.storageLocations} bins · {w.stockLines} stock lines</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.name ?? 'Warehouse'} size="lg">
        {open && (
          <div className="space-y-lg">
            <DetailList items={[['Code', open.code], ['Province', open.province], ['City', open.city], ['Address', open.address || 'Not set'], ['Status', open.active ? 'Active' : 'Switched off']]} />
            <div>
              <h3 className="font-title text-body-medium mb-sm">Staff</h3>
              {open.managers.length === 0 ? <p className="font-body text-body-sm text-logo-slate">Nobody is assigned yet. Add staff under Staff & Permissions.</p> : (
                <ul className="divide-y divide-border">{open.managers.map((m) => <li key={m.email} className="py-sm font-body text-body-sm flex justify-between gap-md"><span>{m.name}<span className="block text-logo-slate">{m.email}</span></span><span className="text-logo-slate">{m.position}</span></li>)}</ul>
              )}
            </div>
            <Bins warehouse={open} editable={editable} />
            {editable && <Button variant={open.active ? 'danger' : 'primary'} loading={busy === 't'} onClick={() => toggle(open)}>{open.active ? 'Switch this warehouse off' : 'Switch this warehouse on'}</Button>}
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
