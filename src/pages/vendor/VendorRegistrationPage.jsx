import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Checkbox from '../../components/ui/Checkbox';
import DocumentUploader from '../../components/portal/DocumentUploader';
import { DOCUMENT_TYPES } from '../../data/mockVendorPortal';
import { categories } from '../../data/mockCategories';
import { submitVendorApplication } from '../../services/vendorApi';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import PasswordField from '../../components/ui/PasswordField';
import { cx } from '../../utils/format';

const STEPS = [
  { title: 'Business details', sub: 'Legal name & store' },
  { title: 'Bank & tax', sub: 'Where we pay you' },
  { title: 'Documents', sub: 'Upload & submit' },
];
const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'];
const BANKS = ['Absa', 'Capitec Business', 'Discovery Bank', 'FNB', 'Investec', 'Nedbank', 'Standard Bank', 'TymeBank', 'Other'];

/** Validates one step and returns an errors object. */
function validate(step, f, docs, signedIn) {
  const e = {};
  if (step === 0) {
    if (!f.legalName.trim()) e.legalName = 'Required.';
    if (!f.ownerName.trim()) e.ownerName = 'Required.';
    if (!f.addressLine1.trim()) e.addressLine1 = 'Required.';
    if (!/^\d{4}$/.test(f.postalCode)) e.postalCode = 'Use the 4-digit postal code.';
    if (!signedIn && (f.password.length < 8 || !/\d/.test(f.password) || !/[A-Za-z]/.test(f.password))) e.password = 'Use 8+ characters with at least one letter and one number.';
    if (!f.storeName.trim()) e.storeName = 'Required.';
    if (f.entityType === 'company' && !/^\d{4}\/\d{6}\/\d{2}$/.test(f.registrationNo)) e.registrationNo = 'Use the CIPC format, e.g. 2019/482215/07.';
    if (!f.contactName.trim()) e.contactName = 'Required.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.';
    if (!/^(\+27|0)\d{9}$/.test(f.phone.replace(/\s/g, ''))) e.phone = 'Enter a South African number, e.g. 082 555 0192.';
    if (!f.category) e.category = 'Choose your main category.';
    if (!f.city.trim()) e.city = 'Required.';
  }
  if (step === 1) {
    if (!f.bankName) e.bankName = 'Choose your bank.';
    if (!f.accountHolder.trim()) e.accountHolder = 'Required.';
    if (!/^\d{7,12}$/.test(f.accountNo)) e.accountNo = 'Use 7–12 digits.';
    if (!/^\d{6}$/.test(f.branchCode)) e.branchCode = 'Use the 6-digit branch code.';
    if (f.vatRegistered && !/^4\d{9}$/.test(f.vatNo)) e.vatNo = 'SA VAT numbers are 10 digits starting with 4.';
  }
  if (step === 2) {
    DOCUMENT_TYPES.filter((t) => (t.value === 'cipc' ? f.entityType === 'company' : t.required) || (t.value === 'vat' && f.vatRegistered)).forEach((t) => { if (!docs[t.value]) e[t.value] = 'Please upload this document.'; });
    if (!f.acceptTerms) e.acceptTerms = 'Please accept the vendor agreement.';
  }
  return e;
}

/**
 * Vendor application (Stitch "Vendor Registration (Multi-step)"). Martify reviews
 * each application and the documents before the vendor can list products.
 */
export default function VendorRegistrationPage() {
  usePageTitle('Apply to sell on Martify');
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, acceptSession, refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState({});
  const [f, setF] = useState({
    entityType: 'company', legalName: '', storeName: '', registrationNo: '', ownerName: '', contactName: '', email: user?.email ?? '', phone: '', category: '',
    addressLine1: '', addressLine2: '', suburb: '', city: '', province: 'Gauteng', postalCode: '', password: '',
    bankName: '', accountHolder: '', accountType: 'Business cheque', accountNo: '', branchCode: '', vatRegistered: false, vatNo: '', acceptTerms: false,
  });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const docTypes = DOCUMENT_TYPES.map((t) => (t.value === 'vat' ? { ...t, required: f.vatRegistered } : t.value === 'cipc' ? { ...t, required: f.entityType === 'company' } : t));

  const next = async (e) => {
    e.preventDefault();
    const errs = validate(step, f, docs, Boolean(user));
    setErrors(errs);
    if (Object.keys(errs).length) { requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus()); return; }
    if (step < 2) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setBusy(true);
    try {
      const { password, ...rest } = f;
      const res = await submitVendorApplication({ ...rest, ...(user ? {} : { password }), category: f.category === 'other' ? '' : f.category }, docs);
      sessionStorage.setItem('mf.vendorApplication', JSON.stringify({ applicationId: res.applicationId, submittedAt: res.submittedAt, storeName: res.storeName }));
      if (res.token) acceptSession(res);
      else await refresh();
      navigate('/vendor/pending');
    } catch (ex) {
      // Show field errors from the server on the step that holds the field.
      setErrors(ex.fields ?? {});
      const fields = Object.keys(ex.fields ?? {});
      const step0 = ['legalName', 'storeName', 'registrationNo', 'ownerName', 'contactName', 'email', 'phone', 'addressLine1', 'city', 'province', 'postalCode', 'password'];
      const step1 = ['bankName', 'accountHolder', 'accountNo', 'branchCode', 'vatNo'];
      if (fields.some((k) => step0.includes(k))) setStep(0);
      else if (fields.some((k) => step1.includes(k))) setStep(1);
      toast(ex.message, { tone: 'error' });
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto px-lg sm:px-xl py-2xl space-y-xl">
      <div className="text-center">
        <h1 className="font-display text-hero-display-mobile md:text-section-display text-on-surface mb-xs">Apply to sell on Martify</h1>
        <p className="font-body text-body text-logo-slate">Three short steps. We'll review your details and documents before your store opens.</p>
      </div>

      <ol className="grid grid-cols-3 gap-sm bg-surface border border-border rounded-md p-sm">
        {STEPS.map((s, i) => (
          <li key={s.title} aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i > step} onClick={() => setStep(i)} className={cx('w-full flex items-center gap-sm rounded-md px-sm sm:px-md py-sm text-left', i === step && 'bg-muted', i > step && 'cursor-default')}>
              <span className={cx('w-7 h-7 rounded-full inline-flex items-center justify-center font-label text-label shrink-0', i <= step ? 'bg-primary text-on-primary' : 'bg-muted text-on-surface')}>{i < step ? '✓' : i + 1}</span>
              <span className="hidden sm:block min-w-0">
                <span className={cx('block font-navigation text-navigation', i === step ? 'text-primary' : 'text-on-surface')}>{s.title}</span>
                <span className="block font-label text-label text-logo-slate">{s.sub}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="sm:hidden -mt-md text-center font-navigation text-navigation text-primary">Step {step + 1}: {STEPS[step].title}</p>

      <form onSubmit={next} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        {step === 0 && (
          <div key="s0" className="grid grid-cols-1 sm:grid-cols-2 gap-lg animate-fade-in">
            <fieldset className="sm:col-span-2 flex flex-wrap gap-lg">
              <legend className="font-label text-label text-logo-slate mb-xs">Business type</legend>
              <Checkbox type="radio" name="entity" label="Registered company (Pty) Ltd" checked={f.entityType === 'company'} onChange={() => setF({ ...f, entityType: 'company' })} />
              <Checkbox type="radio" name="entity" label="Sole proprietor" checked={f.entityType === 'sole'} onChange={() => setF({ ...f, entityType: 'sole' })} />
            </fieldset>
            <Field label="Legal business name" value={f.legalName} onChange={set('legalName')} error={errors.legalName} autoComplete="organization" />
            <Field label="Store name shown to customers" value={f.storeName} onChange={set('storeName')} error={errors.storeName} />
            {f.entityType === 'company' && <Field label="CIPC registration number" placeholder="2019/482215/07" value={f.registrationNo} onChange={set('registrationNo')} error={errors.registrationNo} />}
            <Field as="select" label="Main product category" value={f.category} onChange={set('category')} error={errors.category}>
              <option value="">Choose a category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="other">Other</option>
            </Field>
            <Field label="Owner or authorised representative" value={f.ownerName} onChange={set('ownerName')} error={errors.ownerName} />
            <Field label="Contact person" value={f.contactName} onChange={set('contactName')} error={errors.contactName} autoComplete="name" />
            <Field type="email" label="Email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" />
            <Field type="tel" label="Mobile number" value={f.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
            <Field className="sm:col-span-2" label="Business street address" value={f.addressLine1} onChange={set('addressLine1')} error={errors.addressLine1} autoComplete="address-line1" />
            <Field label="Unit or building (optional)" value={f.addressLine2} onChange={set('addressLine2')} autoComplete="address-line2" />
            <Field label="Suburb (optional)" value={f.suburb} onChange={set('suburb')} />
            <Field label="City or town" value={f.city} onChange={set('city')} error={errors.city} autoComplete="address-level2" />
            <Field as="select" label="Province" value={f.province} onChange={set('province')}>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </Field>
            <Field label="Postal code" inputMode="numeric" value={f.postalCode} onChange={set('postalCode')} error={errors.postalCode} autoComplete="postal-code" />
            {!user && (
              <div className="sm:col-span-2 border-t border-border pt-lg">
                <p className="font-body text-body-sm text-logo-slate mb-md">Your seller account uses the email above. Choose a password to sign in to Vendor Central.</p>
                <PasswordField label="Password" autoComplete="new-password" value={f.password} onChange={set('password')} error={errors.password} />
              </div>
            )}
          </div>
        )}
        {step === 1 && (
          <div key="s1" className="grid grid-cols-1 sm:grid-cols-2 gap-lg animate-fade-in">
            <p className="sm:col-span-2 font-body text-body-sm text-logo-slate">Payouts go only to this account once Martify has checked your bank confirmation letter.</p>
            <Field as="select" label="Bank" value={f.bankName} onChange={set('bankName')} error={errors.bankName}>
              <option value="">Choose your bank</option>
              {BANKS.map((b) => <option key={b}>{b}</option>)}
            </Field>
            <Field label="Account holder" value={f.accountHolder} onChange={set('accountHolder')} error={errors.accountHolder} />
            <Field as="select" label="Account type" value={f.accountType} onChange={set('accountType')}>
              {['Business cheque', 'Current', 'Savings'].map((t) => <option key={t}>{t}</option>)}
            </Field>
            <Field label="Account number" inputMode="numeric" autoComplete="off" value={f.accountNo} onChange={set('accountNo')} error={errors.accountNo} />
            <Field label="Branch code" inputMode="numeric" value={f.branchCode} onChange={set('branchCode')} error={errors.branchCode} hint="Most banks use a universal branch code." />
            <div className="sm:col-span-2 space-y-md border-t border-border pt-lg">
              <Checkbox label="My business is VAT registered" description="Your VAT number appears on customer invoices." checked={f.vatRegistered} onChange={set('vatRegistered')} />
              {f.vatRegistered && <Field label="VAT number" inputMode="numeric" value={f.vatNo} onChange={set('vatNo')} error={errors.vatNo} className="animate-fade-in sm:max-w-xs" />}
            </div>
          </div>
        )}
        {step === 2 && (
          <div key="s2" className="space-y-lg animate-fade-in">
            <DocumentUploader types={docTypes} files={docs} errors={errors} onPick={(t, file) => setDocs((d) => ({ ...d, [t]: file }))} onRemove={(t) => setDocs((d) => { const x = { ...d }; delete x[t]; return x; })} />
            <Checkbox
              label={<>I accept the <Link to="/terms" target="_blank" className="text-primary underline">vendor agreement</Link> and confirm the details are correct.</>}
              description="Martify sells as your agent and issues invoices in your business name."
              checked={f.acceptTerms}
              onChange={set('acceptTerms')}
            />
            {errors.acceptTerms && <p className="font-label text-label text-error -mt-md">{errors.acceptTerms}</p>}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-between gap-sm pt-md border-t border-border">
          {step > 0 ? <Button variant="ghost" icon="arrow_back" onClick={() => setStep(step - 1)}>Back</Button> : <Button variant="ghost" to="/login">I already sell on Martify</Button>}
          <Button type="submit" loading={busy} iconRight={step < 2 ? 'arrow_forward' : undefined}>{step < 2 ? 'Continue' : 'Submit application'}</Button>
        </div>
      </form>
    </div>
  );
}
