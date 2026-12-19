import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Field from '../../components/ui/Field';
import Checkbox from '../../components/ui/Checkbox';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { deleteAddress, saveAddress, validateAddress } from '../../services/accountApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];
const EMPTY = { label: '', recipient: '', line1: '', line2: '', suburb: '', city: '', province: 'Gauteng', postalCode: '', phone: '', instructions: '', isDefault: false };

/** Saved delivery addresses with add / edit / remove / set default (Stitch "Delivery Addresses"). */
export default function DeliveryAddressesPage() {
  usePageTitle('Delivery Addresses');
  const { user, setUser } = useAuth();
  const { toast } = useToast();
  const addresses = user?.addresses ?? [];
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const open = (a) => { setEditing(a ? { ...EMPTY, ...a } : { ...EMPTY, recipient: `${user.firstName} ${user.lastName}`, phone: user.mobile }); setErrors({}); };
  const set = (k) => (e) => setEditing((a) => ({ ...a, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateAddress(editing);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const list = await saveAddress(addresses, editing);
      setUser({ ...user, addresses: list });
      toast(editing.id ? 'Address updated.' : 'Address added.');
      setEditing(null);
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a) => {
    setBusyId(a.id);
    const list = await deleteAddress(addresses, a.id);
    setUser({ ...user, addresses: list });
    setBusyId(null);
    toast(`${a.label} address removed.`);
  };

  const makeDefault = async (a) => {
    setBusyId(a.id);
    const list = await saveAddress(addresses, { ...a, isDefault: true });
    setUser({ ...user, addresses: list });
    setBusyId(null);
  };

  return (
    <AccountPage title="Delivery addresses" description="Save home or work addresses for faster checkout." actions={<Button icon="add" onClick={() => open(null)}>Add address</Button>}>
      {addresses.length === 0 ? (
        <EmptyState icon="location_on" title="No saved addresses" action={<Button onClick={() => open(null)}>Add your first address</Button>}>You can also collect from a Retail Point at checkout.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {addresses.map((a, i) => (
            <li key={a.id} className={`stagger-item bg-surface rounded-md p-lg sm:p-xl flex flex-col justify-between gap-lg ${a.isDefault ? 'border-2 border-primary' : 'border border-border'}`} style={{ '--i': i }}>
              <div>
                <div className="flex items-center gap-sm mb-sm">
                  <h2 className="font-title text-title-md text-on-surface">{a.label}</h2>
                  {a.isDefault && <Badge tone="primary" size="sm">Default</Badge>}
                </div>
                <address className="not-italic font-body text-body-sm text-logo-slate space-y-[2px]">
                  <span className="block text-on-surface">{a.recipient}</span>
                  <span className="block">{a.line1}{a.line2 && `, ${a.line2}`}</span>
                  <span className="block">{a.suburb}, {a.city}, {a.province}, {a.postalCode}</span>
                  {a.phone && <span className="block tabular-nums">{a.phone}</span>}
                  {a.instructions && <span className="block italic">“{a.instructions}”</span>}
                </address>
              </div>
              <div className="flex flex-wrap items-center gap-md pt-md border-t border-border font-navigation text-navigation">
                {!a.isDefault && <button type="button" disabled={busyId === a.id} onClick={() => makeDefault(a)} className="text-primary hover:underline disabled:opacity-50">Set as default</button>}
                <button type="button" onClick={() => open(a)} className="text-primary hover:underline">Edit</button>
                <button type="button" disabled={busyId === a.id} onClick={() => remove(a)} className="text-error hover:underline disabled:opacity-50 ml-auto">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'Add a new address'} size="lg">
        {editing && (
          <form onSubmit={submit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="Address label" placeholder="Home, Work…" value={editing.label} onChange={set('label')} error={errors.label} required />
            <Field label="Recipient full name" autoComplete="name" value={editing.recipient} onChange={set('recipient')} error={errors.recipient} required />
            <Field className="sm:col-span-2" label="Street address" autoComplete="address-line1" value={editing.line1} onChange={set('line1')} error={errors.line1} required />
            <Field className="sm:col-span-2" label="Complex, unit or building (optional)" autoComplete="address-line2" value={editing.line2} onChange={set('line2')} />
            <Field label="Suburb" value={editing.suburb} onChange={set('suburb')} error={errors.suburb} required />
            <Field label="City or town" autoComplete="address-level2" value={editing.city} onChange={set('city')} error={errors.city} required />
            <Field as="select" label="Province" value={editing.province} onChange={set('province')}>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </Field>
            <Field label="Postal code" inputMode="numeric" maxLength={4} autoComplete="postal-code" value={editing.postalCode} onChange={set('postalCode')} error={errors.postalCode} required />
            <Field label="Phone for the driver" type="tel" autoComplete="tel" value={editing.phone} onChange={set('phone')} error={errors.phone} />
            <Field label="Delivery instructions (optional)" placeholder="Gate code, leave at reception…" value={editing.instructions} onChange={set('instructions')} />
            <div className="sm:col-span-2"><Checkbox label="Make this my default delivery address" checked={editing.isDefault} onChange={set('isDefault')} /></div>
            <div className="sm:col-span-2 flex justify-end gap-sm pt-md border-t border-border">
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save address</Button>
            </div>
          </form>
        )}
      </Modal>
    </AccountPage>
  );
}
