import { useEffect, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import DocumentUploader from '../../components/portal/DocumentUploader';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Checkbox from '../../components/ui/Checkbox';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { getVendorProfile, saveVendorBank, saveVendorProfile, uploadVendorDocument } from '../../services/vendorApi';
import { DOCUMENT_TYPES } from '../../data/mockVendorPortal';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

/**
 * Business profile, bank details and documents (Stitch "Business Profile, Bank Details & Docs").
 * Changing bank details pauses payouts until Martify verifies the new account.
 */
export default function VendorProfilePage() {
  usePageTitle('Business Profile');
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [bank, setBank] = useState({ bankName: '', accountHolder: '', accountNo: '', branchCode: '' });
  const [bankErr, setBankErr] = useState({});
  const [uploading, setUploading] = useState(null);

  useEffect(() => { getVendorProfile().then((p) => { setProfile(p); setForm(p); }); }, []);
  if (!form) return <PortalPage title="Business profile"><Skeleton className="h-96" /></PortalPage>;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setAddr = (k) => (e) => setForm((f) => ({ ...f, dispatchAddress: { ...f.dispatchAddress, [k]: e.target.value } }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { profile: p } = await saveVendorProfile(form);
      setProfile(p);
      setForm(p);
      toast('Business details saved.');
    } catch (ex) {
      toast(ex.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const saveBank = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!bank.bankName.trim()) errs.bankName = 'Required.';
    if (!bank.accountHolder.trim()) errs.accountHolder = 'Required.';
    if (!/^\d{7,12}$/.test(bank.accountNo)) errs.accountNo = 'Use 7–12 digits.';
    if (!/^\d{6}$/.test(bank.branchCode)) errs.branchCode = 'Use the 6-digit branch code.';
    setBankErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const { profile: p } = await saveVendorBank({ bankName: bank.bankName, accountHolder: bank.accountHolder, accountNo: bank.accountNo, branchCode: bank.branchCode });
      setProfile(p);
      setForm(p);
      setBankOpen(false);
      toast('Bank details updated. Upload a new bank confirmation letter so we can verify them.', { tone: 'info' });
    } catch (ex) {
      toast(ex.message, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const upload = async (type, file) => {
    const label = DOCUMENT_TYPES.find((t) => t.value === type)?.label ?? type;
    setUploading(type);
    try {
      await uploadVendorDocument(type, label, file);
      setProfile(await getVendorProfile());
      toast(`${label} uploaded for review.`);
    } catch (ex) {
      toast(ex.message, { tone: 'error' });
    } finally {
      setUploading(null);
    }
  };

  // Latest document per type, keyed for the uploader.
  const files = Object.fromEntries(DOCUMENT_TYPES.map((t) => {
    const d = [...profile.documents].reverse().find((x) => x.kind === t.value);
    return [t.value, d ? { name: d.file, status: uploading === t.value ? 'Uploading…' : d.status } : undefined];
  }).filter(([, v]) => v));

  return (
    <PortalPage title="Business profile" description="Your business details, payout account and compliance documents.">
      <form onSubmit={save} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        <div className="flex items-center justify-between gap-md">
          <h2 className="font-title text-title-md text-on-surface">Business details</h2>
          <Badge tone="success" size="sm">{profile.status}</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
          <Field label="Store name" value={form.storeName} onChange={set('storeName')} />
          <Field label="Legal name" value={form.legalName} onChange={set('legalName')} />
          <Field label="CIPC registration number" value={form.registrationNo} readOnly hint="Contact Martify to change this." />
          <Field label="Contact person" value={form.contactName} onChange={set('contactName')} />
          <Field type="email" label="Orders email" value={form.email} onChange={set('email')} />
          <Field type="tel" label="Phone" value={form.phone} onChange={set('phone')} />
          <div className="sm:col-span-2 space-y-md">
            <Checkbox label="VAT registered" description="Your VAT number is printed on customer invoices issued in your name." checked={form.vatRegistered} onChange={set('vatRegistered')} />
            {form.vatRegistered && <Field label="VAT number" value={form.vatNo} onChange={set('vatNo')} className="sm:max-w-xs" />}
          </div>
        </div>
        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-lg border-t border-border pt-lg">
          <legend className="font-title text-body-medium text-on-surface mb-md">Collection address (for Shipday drivers)</legend>
          <Field label="Street address" value={form.dispatchAddress.line1} onChange={setAddr('line1')} />
          <Field label="Unit, building (optional)" value={form.dispatchAddress.line2} onChange={setAddr('line2')} />
          <Field label="Suburb" value={form.dispatchAddress.suburb} onChange={setAddr('suburb')} />
          <Field label="City" value={form.dispatchAddress.city} onChange={setAddr('city')} />
          <Field label="Province" value={form.dispatchAddress.province} onChange={setAddr('province')} />
          <Field label="Postal code" inputMode="numeric" value={form.dispatchAddress.postalCode} onChange={setAddr('postalCode')} />
        </fieldset>
        <div className="flex justify-end"><Button type="submit" loading={busy && !bankOpen}>Save details</Button></div>
      </form>

      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
        <div className="flex items-center justify-between gap-md">
          <h2 className="font-title text-title-md text-on-surface">Payout bank account</h2>
          {profile.bank.verified ? <Badge tone="success" size="sm">Verified</Badge> : <Badge tone="danger" size="sm">Awaiting verification</Badge>}
        </div>
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-md font-body text-body-sm">
          <div><dt className="font-label text-label text-logo-slate">Bank</dt><dd>{profile.bank.bankName}</dd></div>
          <div><dt className="font-label text-label text-logo-slate">Account</dt><dd className="tabular-nums">•••• {profile.bank.accountLast4}</dd></div>
          <div><dt className="font-label text-label text-logo-slate">Branch code</dt><dd className="tabular-nums">{profile.bank.branchCode}</dd></div>
          <div><dt className="font-label text-label text-logo-slate">Holder</dt><dd>{profile.bank.accountHolder}</dd></div>
        </dl>
        <Button variant="secondary" size="sm" onClick={() => { setBank({ bankName: profile.bank.bankName, accountHolder: profile.bank.accountHolder, accountNo: '', branchCode: profile.bank.branchCode }); setBankErr({}); setBankOpen(true); }}>Change bank account</Button>
      </section>

      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
        <h2 className="font-title text-title-md text-on-surface">Compliance documents</h2>
        <DocumentUploader types={DOCUMENT_TYPES} files={files} onPick={upload} />
        <ul className="font-label text-label text-logo-slate space-y-xs">
          {profile.documents.filter((d) => d.expiresAt).map((d) => <li key={d.id}>{d.type} expires {formatDate(d.expiresAt)}. Upload a new one before then.</li>)}
        </ul>
      </section>

      <Modal open={bankOpen} onClose={() => setBankOpen(false)} title="Change bank account" size="sm">
        <form onSubmit={saveBank} noValidate className="space-y-lg">
          <p className="font-body text-body-sm text-logo-slate">Payouts pause until Martify verifies the new account against a bank confirmation letter.</p>
          <Field label="Bank" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} error={bankErr.bankName} />
          <Field label="Account holder" value={bank.accountHolder} onChange={(e) => setBank({ ...bank, accountHolder: e.target.value })} error={bankErr.accountHolder} />
          <Field label="Account number" inputMode="numeric" autoComplete="off" value={bank.accountNo} onChange={(e) => setBank({ ...bank, accountNo: e.target.value })} error={bankErr.accountNo} />
          <Field label="Branch code" inputMode="numeric" value={bank.branchCode} onChange={(e) => setBank({ ...bank, branchCode: e.target.value })} error={bankErr.branchCode} />
          <div className="flex justify-end gap-sm">
            <Button variant="ghost" onClick={() => setBankOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Save account</Button>
          </div>
        </form>
      </Modal>
    </PortalPage>
  );
}
