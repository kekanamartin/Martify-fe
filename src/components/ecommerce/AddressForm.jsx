import { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Checkbox from '../ui/Checkbox';
import { shopApi } from '../../services/shopApi';

export const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];
const EMPTY = { label: '', recipient: '', phone: '', line1: '', line2: '', suburb: '', city: '', province: 'Gauteng', postalCode: '', isDefault: false };

/** Add or edit a delivery address through the API. Field errors come from the server. */
export default function AddressForm({ initial, defaultRecipient = '', defaultPhone = '', onSaved, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, recipient: defaultRecipient, phone: defaultPhone ?? '', ...initial });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    setFormError('');
    setErrors({});
    const body = {
      label: form.label, recipient: form.recipient, phone: form.phone, line1: form.line1, line2: form.line2 || undefined,
      suburb: form.suburb || undefined, city: form.city, province: form.province, postalCode: form.postalCode, isDefault: Boolean(form.isDefault),
    };
    try {
      const saved = form.id ? await shopApi.updateAddress(form.id, body) : await shopApi.createAddress(body);
      onSaved(saved);
    } catch (err) {
      setErrors(err.fields ?? {});
      setFormError(Object.keys(err.fields ?? {}).length ? 'Please check the highlighted fields.' : err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
      <Field label="Label (for example Home or Work)" value={form.label} onChange={set('label')} error={errors.label} required />
      <Field label="Recipient name" autoComplete="name" value={form.recipient} onChange={set('recipient')} error={errors.recipient} required />
      <Field label="Phone for the courier" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint="For example 082 555 0148" required />
      <Field className="sm:col-span-2" label="Street address" autoComplete="address-line1" value={form.line1} onChange={set('line1')} error={errors.line1} required />
      <Field className="sm:col-span-2" label="Complex, unit or building (optional)" autoComplete="address-line2" value={form.line2 ?? ''} onChange={set('line2')} error={errors.line2} />
      <Field label="Suburb" value={form.suburb ?? ''} onChange={set('suburb')} error={errors.suburb} />
      <Field label="City or town" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} required />
      <Field as="select" label="Province" value={form.province} onChange={set('province')} error={errors.province}>
        {PROVINCES.map((p) => <option key={p}>{p}</option>)}
      </Field>
      <Field label="Postal code" inputMode="numeric" autoComplete="postal-code" maxLength={4} value={form.postalCode} onChange={set('postalCode')} error={errors.postalCode} required />
      <div className="sm:col-span-2"><Checkbox label="Use as my default address" checked={Boolean(form.isDefault)} onChange={set('isDefault')} /></div>
      {formError && <p role="alert" className="sm:col-span-2 font-label text-label text-error">{formError}</p>}
      <div className="sm:col-span-2 flex flex-wrap gap-sm justify-end">
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={saving}>{form.id ? 'Save address' : 'Add address'}</Button>
      </div>
    </form>
  );
}

AddressForm.propTypes = {
  initial: PropTypes.object, defaultRecipient: PropTypes.string, defaultPhone: PropTypes.string,
  onSaved: PropTypes.func.isRequired, onCancel: PropTypes.func,
};
