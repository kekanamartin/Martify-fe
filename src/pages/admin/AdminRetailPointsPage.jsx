import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Checkbox from '../../components/ui/Checkbox';
import { PROVINCES } from '../../components/ecommerce/AddressForm';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';

const EMPTY = { code: '', name: '', province: 'Gauteng', address: '', suburb: '', city: '', postalCode: '', phone: '', openingHours: '', latitude: '', longitude: '', active: true };

/** Create or edit one Retail Point. */
function RetailPointForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial ? { ...EMPTY, ...Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v ?? ''])) } : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = { code: f.code.trim(), name: f.name, province: f.province, address: f.address, suburb: f.suburb || undefined, city: f.city, postalCode: f.postalCode || undefined, phone: f.phone || undefined, openingHours: f.openingHours || undefined, latitude: f.latitude === '' ? undefined : Number(f.latitude), longitude: f.longitude === '' ? undefined : Number(f.longitude), active: Boolean(f.active) };
    try {
      await (initial ? shopApi.adminUpdateRetailPoint(initial.id, body) : shopApi.adminCreateRetailPoint(body));
      onSaved();
    } catch (err) {
      setErrors({ form: err.message, ...(err.fields ?? {}) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="p-xl grid grid-cols-1 sm:grid-cols-2 gap-lg">
      <Field label="Code" value={f.code} onChange={set('code')} error={errors.code} hint="For example RP-GP-0003" required />
      <Field label="Name" value={f.name} onChange={set('name')} error={errors.name} required />
      <Field className="sm:col-span-2" label="Street address" value={f.address} onChange={set('address')} error={errors.address} required />
      <Field label="Suburb" value={f.suburb} onChange={set('suburb')} error={errors.suburb} />
      <Field label="City" value={f.city} onChange={set('city')} error={errors.city} required />
      <Field as="select" label="Province" value={f.province} onChange={set('province')} error={errors.province}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</Field>
      <Field label="Postal code" maxLength={4} value={f.postalCode} onChange={set('postalCode')} error={errors.postalCode} />
      <Field label="Phone" value={f.phone} onChange={set('phone')} error={errors.phone} />
      <Field label="Opening hours" value={f.openingHours} onChange={set('openingHours')} error={errors.openingHours} placeholder="Mon-Fri 08:00-17:00" />
      <Field label="Latitude" type="number" step="any" value={f.latitude} onChange={set('latitude')} error={errors.latitude} />
      <Field label="Longitude" type="number" step="any" value={f.longitude} onChange={set('longitude')} error={errors.longitude} />
      <div className="sm:col-span-2"><Checkbox label="Active (customers can choose it at checkout)" checked={Boolean(f.active)} onChange={set('active')} /></div>
      {errors.form && <p role="alert" className="sm:col-span-2 font-label text-label text-error">{errors.form}</p>}
      <div className="sm:col-span-2 flex justify-end gap-sm"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{initial ? 'Save Retail Point' : 'Create Retail Point'}</Button></div>
    </form>
  );
}

/** Admin › Retail Points: basic create and edit. Retail Points are switched off, never deleted. */
export default function AdminRetailPointsPage() {
  usePageTitle('Retail Points');
  const { toast } = useToast();
  const query = useAsync(() => shopApi.adminRetailPoints(), []);
  const [editing, setEditing] = useState(null);
  return (
    <PortalPage title="Retail Points" description="Collection points customers can choose at checkout." actions={<Button icon="add" onClick={() => setEditing({})}>Add Retail Point</Button>}>
      <AsyncState query={query}>
        {({ items }) => items.length === 0 ? <EmptyState icon="storefront" title="No Retail Points yet" action={<Button onClick={() => setEditing({})}>Add the first one</Button>} /> : (
          <ul className="divide-y divide-border bg-surface border border-border rounded-md">
            {items.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-md px-lg py-md">
                <div className="min-w-0">
                  <p className="font-title text-body-medium text-on-surface">{r.name} <span className="font-label text-label text-logo-slate">{r.code}</span></p>
                  <p className="font-body text-body-sm text-logo-slate">{r.address}, {r.suburb ? `${r.suburb}, ` : ''}{r.city}, {r.province}{r.openingHours && ` · ${r.openingHours}`}</p>
                </div>
                <div className="flex items-center gap-sm"><Badge tone={r.active ? 'success' : 'outline'} size="sm">{r.active ? 'Active' : 'Switched off'}</Badge><Button size="sm" variant="secondary" icon="edit" onClick={() => setEditing({ initial: r })}>Edit</Button></div>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.initial ? 'Edit Retail Point' : 'New Retail Point'} size="lg">
        {editing && <RetailPointForm initial={editing.initial} onClose={() => setEditing(null)} onSaved={() => { toast('Retail Point saved.'); setEditing(null); query.reload(); }} />}
      </Modal>
    </PortalPage>
  );
}
