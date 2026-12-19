import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { addCommissionRule, getCommissionRules } from '../../services/adminApi';
import { formatDate } from '../../utils/format';

const SCOPES = ['Category', 'Vendor', 'Retail Point', 'Warehouse fee', 'Delivery', 'Marketplace fee'];
const FIXED_TARGETS = {
  'Retail Point': ['Collection commission', 'Return commission'],
  'Warehouse fee': ['Handling, small', 'Handling, medium', 'Handling, large', 'Storage after 35 days (per item per week)'],
  Delivery: ['Delivery commission'],
  'Marketplace fee': ['Marketplace fee per order'],
};
const today = () => new Date().toISOString().slice(0, 10);
const show = (r) => (r.type === 'percent' ? `${Math.round(r.value * 1000) / 10}%` : `R${r.value.toLocaleString('en-ZA')}`);

/**
 * Commission & fee rules (Stitch "Commission Rules"). Rules are effective-dated: a new
 * rule closes the current one the day before it starts, and old rules stay for history.
 */
export default function AdminCommissionsPage() {
  usePageTitle('Commission Rules');
  const { data, loading, reload } = useAsync(() => getCommissionRules(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [history, setHistory] = useState(false);

  const targets = form && (form.scope === 'Category' ? data.categories.map((c) => c.name) : form.scope === 'Vendor' ? data.vendors.map((v) => v.name) : FIXED_TARGETS[form.scope]);
  const save = async (e) => {
    e.preventDefault();
    const value = form.type === 'percent' ? Number(form.value) / 100 : Number(form.value);
    if (await run('save', () => addCommissionRule({ scope: form.scope, target: form.target, type: form.type, value, effectiveFrom: form.effectiveFrom }), 'Rule saved. The previous rule ends the day before.')) { setForm(null); reload(); }
  };
  const newRule = (scope = 'Category') => setForm({ scope, target: '', type: ['Category', 'Vendor'].includes(scope) ? 'percent' : 'fixed', value: '', effectiveFrom: today() });

  const columns = [
    { key: 'scope', header: 'Scope', render: (r) => <Badge tone="outline" size="sm">{r.scope}</Badge> },
    { key: 'target', header: 'Applies to', render: (r) => <span className="text-on-surface">{r.target}</span> },
    { key: 'value', header: 'Rate', align: 'right', sort: (r) => r.value, render: show },
    { key: 'effectiveFrom', header: 'From', render: (r) => <span className="tabular-nums">{formatDate(r.effectiveFrom)}</span> },
    { key: 'effectiveTo', header: 'Until', render: (r) => (r.effectiveTo ? <span className="tabular-nums text-logo-slate">{formatDate(r.effectiveTo)}</span> : <Badge tone="success" size="sm">Current</Badge>) },
    { key: 'by', header: 'Set by', render: (r) => <span className="text-logo-slate">{r.by}</span> },
  ];
  const rows = (data?.rules ?? []).filter((r) => history || !r.effectiveTo);

  return (
    <PortalPage title="Commission rules" description="Commissions and fees are settings, not code. Values are the recommended defaults until Martify confirms them." actions={<Button icon="add" onClick={() => newRule()}>New rule</Button>}>
      <DataTable columns={columns} rows={rows} loading={loading} pageSize={25} searchText={(r) => `${r.scope} ${r.target}`} searchPlaceholder="Category, vendor or fee"
        toolbar={<Checkbox label="Show past rules" checked={history} onChange={(e) => setHistory(e.target.checked)} />}
        filters={[{ value: 'all', label: 'All' }, ...SCOPES.map((s) => ({ value: s, label: s, test: (r) => r.scope === s }))]} />

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="New commission or fee rule" size="md">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <Field as="select" label="Scope" value={form.scope} onChange={(e) => newRule(e.target.value)}>
                {SCOPES.map((s) => <option key={s}>{s}</option>)}
              </Field>
              <Field as="select" label="Applies to" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}>
                <option value="">Choose</option>
                {targets.map((t) => <option key={t}>{t}</option>)}
              </Field>
              <Field as="select" label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="percent">Percentage of selling price</option>
                <option value="fixed">Fixed amount (R)</option>
              </Field>
              <Field label={form.type === 'percent' ? 'Rate (%)' : 'Amount (R)'} inputMode="decimal" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
              <Field type="date" label="Effective from" min={today()} value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} className="sm:col-span-2" hint="Orders placed from this date use the new rule. Earlier orders keep the old one." />
            </div>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Save rule</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
