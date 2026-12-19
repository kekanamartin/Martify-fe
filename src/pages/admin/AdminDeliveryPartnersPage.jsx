import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { addLocation, getDeliveryPartners, setLocationStatus } from '../../services/adminApi';

/**
 * Delivery partners (Stitch "Delivery Partners"). Martify uses Shipday only (Q15);
 * drivers are delivery partners with their own wallet. Rates wait for the Shipday price list.
 */
export default function AdminDeliveryPartnersPage() {
  usePageTitle('Delivery Partners');
  const { data, loading, reload } = useAsync(() => getDeliveryPartners(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (await run('add', () => addLocation('partner', form), 'Driver added. They get an invite to the driver pages.')) { setForm(null); reload(); }
  };

  return (
    <PortalPage title="Delivery partners" description="Drivers dispatched through Shipday. Earnings per delivery follow the Shipday price list once it arrives." actions={<Button icon="add" onClick={() => setForm({ name: '', vehicle: 'Panel van', zone: '' })}>Add driver</Button>}>
      <div className="flex items-start gap-md rounded-md bg-muted p-md font-body text-body-sm"><Icon name="hub" className="text-primary text-title-md" />All collections and deliveries are booked through Shipday. Driver earnings rates are pending the Shipday price list from Martin.</div>
      {loading ? <Skeleton className="h-64" /> : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
          {data.map((d, i) => (
            <li key={d.id} className="stagger-item bg-surface border border-border rounded-md p-lg space-y-md" style={{ '--i': i }}>
              <div className="flex items-start justify-between gap-sm">
                <div><h2 className="font-title text-body-medium text-on-surface">{d.name}</h2><p className="font-label text-label text-logo-slate">{d.id} · {d.vehicle} · {d.zone}</p></div>
                <StatusBadge status={d.status} size="sm" />
              </div>
              <dl className="grid grid-cols-3 gap-sm font-body text-body-sm">
                <div><dt className="font-label text-label text-logo-slate">Deliveries</dt><dd className="tabular-nums">{d.deliveries30}</dd></div>
                <div><dt className="font-label text-label text-logo-slate">Success</dt><dd className="tabular-nums">{d.deliveries30 ? `${Math.round((1 - d.failed30 / d.deliveries30) * 100)}%` : '—'}</dd></div>
                <div><dt className="font-label text-label text-logo-slate">Rating</dt><dd className="tabular-nums">{d.rating ?? '—'}</dd></div>
              </dl>
              <Button size="sm" variant={d.status === 'Active' ? 'ghost' : 'secondary'} loading={busy === d.id} onClick={async () => { if (await run(d.id, () => setLocationStatus('partner', d.id, d.status === 'Active' ? 'Suspended' : 'Active'), d.status === 'Active' ? 'Driver suspended.' : 'Driver active.')) reload(); }}>{d.status === 'Active' ? 'Suspend' : 'Activate'}</Button>
            </li>
          ))}
        </ul>
      )}
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Add a driver" size="sm">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <Field as="select" label="Vehicle" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })}>{['Motorbike', 'Car', 'Bakkie', 'Panel van'].map((v) => <option key={v}>{v}</option>)}</Field>
            <Field label="Zone" placeholder="e.g. Pretoria East" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'add'}>Add driver</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
