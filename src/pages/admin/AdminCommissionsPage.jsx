import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import usePaged from '../../hooks/usePaged';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import { adminFin } from '../../services/financeApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatRand } from '../../utils/format';

const TABS = [{ value: 'rules', label: 'Rules' }, { value: 'history', label: 'History' }, { value: 'fees', label: 'Retail Point fees' }, { value: 'entries', label: 'Commission entries' }];

/** Commission rules by category and per vendor, effective-dated with history; Retail Point fees. Only Finance and the Super Admin can change them. */
export default function AdminCommissionsPage() {
  usePageTitle('Commission Rules');
  const { user } = useAuth();
  const canEdit = can(user, ['commission.manage']);
  const [tab, setTab] = useState('rules');
  return (
    <PortalPage title="Commission rules" description="Martify’s commission is a percentage of the item price. A new rate applies to orders placed from the day it starts; older orders keep the rate they were sold at.">
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'rules' && <Rules canEdit={canEdit} history={false} />}
      {tab === 'history' && <Rules canEdit={false} history />}
      {tab === 'fees' && <Fees canEdit={canEdit} />}
      {tab === 'entries' && <Entries />}
    </PortalPage>
  );
}

function Rules({ canEdit, history }) {
  const query = useAsync(() => adminFin.rules({ history }), [history]);
  const [run, busy] = useAction();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ target: 'category', categoryId: '', vendorId: '', ratePct: '', effectiveFrom: '', note: '' });
  const [errors, setErrors] = useState({});
  const save = async (e, data) => {
    e.preventDefault();
    const rate = Number(form.ratePct);
    const err = {};
    if (form.ratePct === '' || Number.isNaN(rate) || rate < 0 || rate > 100) err.ratePct = 'Enter a rate from 0 to 100.';
    if (form.target === 'category' && !form.categoryId) err.categoryId = 'Choose a category.';
    if (form.target === 'vendor' && !form.vendorId) err.vendorId = 'Choose a vendor.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const body = { ratePct: rate, note: form.note || undefined, ...(form.effectiveFrom && { effectiveFrom: new Date(`${form.effectiveFrom}T00:00:00+02:00`).toISOString() }), ...(form.target === 'category' ? { categoryId: form.categoryId } : { vendorId: form.vendorId, ...(form.categoryId && { categoryId: form.categoryId }) }) };
    const r = await run('save', () => adminFin.addRule(body), 'Rule saved. The old rule is kept in the history.');
    if (r) { setOpen(false); query.reload(); }
    void data;
  };
  return (
    <AsyncState query={query}>
      {(d) => (
        <div className="space-y-lg">
          <div className="flex flex-wrap justify-between items-center gap-md">
            <p className="font-body text-body-sm text-logo-slate">Categories or vendors without a rule use the default of {d.defaultRate}%.</p>
            {canEdit && <Button icon="add" onClick={() => setOpen(true)}>New rule</Button>}
          </div>
          <div className="bg-surface border border-border rounded-md overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 640 }}>
              <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th className="px-lg py-md font-normal">Applies to</th><th className="px-lg py-md font-normal text-right">Rate</th><th className="px-lg py-md font-normal">From</th>{history && <th className="px-lg py-md font-normal">Until</th>}<th className="px-lg py-md font-normal">Note</th></tr></thead>
              <tbody className="divide-y divide-border">
                {d.items.map((r) => (
                  <tr key={r.id}>
                    <td className="px-lg py-md">{r.vendor ? `${r.vendor}${r.category ? ` · ${r.category}` : ' (all categories)'}` : r.category}{r.vendor && <Badge size="sm" tone="info" className="ml-sm">Vendor</Badge>}</td>
                    <td className="px-lg py-md text-right tabular-nums font-medium">{r.ratePct}%</td>
                    <td className="px-lg py-md whitespace-nowrap text-logo-slate">{r.effectiveFromText}</td>
                    {history && <td className="px-lg py-md whitespace-nowrap text-logo-slate">{r.effectiveToText ?? (r.current ? 'Now' : 'Planned')}</td>}
                    <td className="px-lg py-md text-logo-slate">{r.note ?? '—'}</td>
                  </tr>
                ))}
                {d.items.length === 0 && <tr><td colSpan={5} className="px-lg py-lg text-logo-slate">No rules yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <Modal open={open} onClose={() => setOpen(false)} title="New commission rule" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy === 'save'} onClick={(e) => save(e, d)}>Save rule</Button></>}>
            <form onSubmit={(e) => save(e, d)} className="space-y-md">
              <Field as="select" label="Applies to" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}><option value="category">A category (all vendors)</option><option value="vendor">One vendor (override)</option></Field>
              {form.target === 'vendor' && <Field as="select" label="Vendor" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} error={errors.vendorId}><option value="">Choose…</option>{d.vendors.map((v) => <option key={v.id} value={v.id}>{v.businessName}</option>)}</Field>}
              <Field as="select" label={form.target === 'vendor' ? 'Category (optional)' : 'Category'} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} error={errors.categoryId}><option value="">{form.target === 'vendor' ? 'All categories' : 'Choose…'}</option>{d.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Field>
              <Field label="Rate (%)" type="number" step="0.01" min="0" max="100" value={form.ratePct} onChange={(e) => setForm({ ...form, ratePct: e.target.value })} error={errors.ratePct} />
              <Field label="Starts on (leave empty for now)" type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} hint="The rule in force today is closed on that day and kept in the history." />
              <Field label="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </form>
          </Modal>
        </div>
      )}
    </AsyncState>
  );
}

function Fees({ canEdit }) {
  const query = useAsync(() => adminFin.fees(), []);
  const [run, busy] = useAction();
  const [v, setV] = useState({ collection: '', return: '' });
  return (
    <AsyncState query={query}>
      {(f) => (
        <div className="space-y-lg max-w-xl">
          <p className="font-body text-body-sm text-logo-slate">A Retail Point earns a fee for each parcel collected and each return accepted. Part of the collection fee is taken back when goods are returned and refunded.</p>
          <form className="grid grid-cols-2 gap-md items-end" onSubmit={async (e) => { e.preventDefault(); const body = { ...(v.collection !== '' && { collection: Number(v.collection) }), ...(v.return !== '' && { return: Number(v.return) }) }; if (await run('fees', () => adminFin.setFees(body), 'Fees saved.')) { setV({ collection: '', return: '' }); query.reload(); } }}>
            <Field label={`Per collection (now ${formatRand(f.collection)})`} type="number" step="0.01" min="0" value={v.collection} onChange={(e) => setV({ ...v, collection: e.target.value })} disabled={!canEdit} />
            <Field label={`Per return (now ${formatRand(f.return)})`} type="number" step="0.01" min="0" value={v.return} onChange={(e) => setV({ ...v, return: e.target.value })} disabled={!canEdit} />
            {canEdit && <Button type="submit" loading={busy === 'fees'}>Save fees</Button>}
          </form>
          <h3 className="font-title text-body-medium text-on-surface">History</h3>
          {f.history.length === 0 ? <p className="font-body text-body-sm text-logo-slate">No changes yet.</p> : <ul className="divide-y divide-border bg-surface border border-border rounded-md">{f.history.map((h, i) => <li key={i} className="px-lg py-sm font-body text-body-sm">{h.key === 'retail_point.collection_fee' ? 'Collection fee' : 'Return fee'}: {formatRand(h.from)} to {formatRand(h.to)} <span className="text-logo-slate">· {h.atText} · {h.by}</span></li>)}</ul>}
        </div>
      )}
    </AsyncState>
  );
}

function Entries() {
  const { query, setPage } = usePaged((p) => adminFin.commissions(p), {}, 20);
  return (
    <ServerTable
      query={query} onPage={setPage} empty="No commission recorded yet" emptyText="Entries appear when parcels are delivered." minWidth={880}
      columns={[
        { key: 'atText', header: 'Date', render: (r) => r.atText },
        { key: 'item', header: 'Item', render: (r) => <span>{r.item}<span className="block font-label text-label text-logo-slate">{r.parcel}</span></span> },
        { key: 'rule', header: 'Rule', render: (r) => <span>{r.rule}<span className="block font-label text-label text-logo-slate">{r.ratePct}% of {formatRand(r.baseAmount)}</span></span> },
        { key: 'commission', header: 'Commission', align: 'right', render: (r) => `${r.kind === 'SALE' ? '' : '−'}${formatRand(r.commission)}` },
        { key: 'vat', header: 'VAT in it', align: 'right', render: (r) => (r.commissionVat ? formatRand(r.commissionVat) : '—') },
      ]}
    />
  );
}
