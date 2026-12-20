import { useEffect, useMemo, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Switch from '../../components/ui/Switch';
import Skeleton from '../../components/ui/Skeleton';
import { getSettings, saveSettings } from '../../services/adminLive';
import { categories } from '../../data/mockCategories';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { bootstrap } from '../../services/bootstrap';

const GROUPS = [
  ['commission', 'Commissions', 'Percentage of the selling price that Martify keeps, by top-level category.'],
  ['retail_point', 'Retail Points', 'Parcel weight limit, holding time, reminders, collection code rules and what Retail Points earn per collection and per return.'],
  ['delivery', 'Delivery', 'Free-delivery threshold and the placeholder weight-band table (until the Shipday price list arrives).'],
  ['warehouse', 'Warehouses and fees', 'How the fulfilling warehouse is chosen, stock adjustment reasons, handling per item by size, and storage after the free period.'],
  ['payout', 'Vendor payouts', 'Used by weekly payouts (Module 4).'],
  ['returns', 'Return windows', 'Change-of-mind and faulty-goods return periods.'],
  ['wallet', 'Customer wallet', 'Top-ups stay off until the Reserve Bank confirms they are allowed.'],
  ['tax', 'Tax', 'VAT is only charged by VAT-registered vendors.'],
  ['retention', 'Data retention', 'POPIA retention periods used by the scheduled clean-up job.'],
  ['catalogue', 'Catalogue', 'Product review and new-arrival rules.'],
];

/** Edits a list of values as text, keeping what is being typed (commas, new lines) until the field is left. */
function ListInput({ label, value, sep, parse = String, onChange, ...rest }) {
  const [text, setText] = useState(Array.isArray(value) ? value.join(sep === ',' ? ', ' : sep) : '');
  return <Field label={label} value={text} rows={4} onChange={(e) => { setText(e.target.value); onChange(e.target.value.split(sep).map((x) => x.trim()).filter(Boolean).map(parse)); }} {...rest} />;
}

/** Weight-band table editor (delivery.weight_bands). */
function BandsEditor({ value, onChange, disabled }) {
  const set = (i, k, v) => onChange(value.map((b, j) => (j === i ? { ...b, [k]: v === '' ? null : Number(v) } : b)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] font-body text-body-sm">
        <thead className="font-label text-label text-logo-slate text-left"><tr><th className="py-xs font-normal">Up to (kg, blank = any)</th><th className="py-xs font-normal">Home delivery (R)</th><th className="py-xs font-normal">Retail Point (R, blank = not allowed)</th></tr></thead>
        <tbody>
          {value.map((b, i) => (
            <tr key={i}>
              {['maxKg', 'home', 'retailPoint'].map((k) => (
                <td key={k} className="pr-sm py-xs"><input disabled={disabled} inputMode="decimal" aria-label={`${k} band ${i + 1}`} value={b[k] ?? ''} onChange={(e) => set(i, k, e.target.value.replace(/[^\d.]/g, ''))} className="w-full min-h-[44px] rounded border-border focus:border-primary focus:ring-0" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Commercial settings: every money rule (commissions, fees, limits, payout rules,
 * return windows, free-delivery threshold) lives in the settings table and is edited
 * here, never in code. Changes are audited with the old and new value.
 */
export default function AdminSettingsPage() {
  usePageTitle('Commercial Settings');
  const { user } = useAuth();
  const canEdit = can(user, ['settings.commercial.write']);
  const [rows, setRows] = useState(null);
  const [values, setValues] = useState({});
  const [error, setError] = useState('');
  const [run, busy] = useAction();

  const load = () =>
    getSettings()
      .then((r) => {
        const list = r.filter((x) => x.group !== 'website');
        setRows(list);
        setValues(Object.fromEntries(list.map((x) => [x.key, x.value])));
      })
      .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const changed = useMemo(() => (rows ?? []).filter((r) => JSON.stringify(r.value) !== JSON.stringify(values[r.key])), [rows, values]);

  if (error) return <PortalPage title="Commercial settings"><p className="font-body text-body text-error">{error}</p></PortalPage>;
  if (!rows) return <PortalPage title="Commercial settings"><Skeleton className="h-96" /></PortalPage>;

  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const save = async () => {
    const payload = Object.fromEntries(changed.map((r) => [r.key, values[r.key]]));
    if (await run('save', () => saveSettings(payload), `${changed.length} setting${changed.length === 1 ? '' : 's'} saved. They apply straight away.`)) {
      await load();
      await bootstrap();
    }
  };

  const input = (r) => {
    const v = values[r.key];
    if (r.key === 'commission.category_rates') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-sm">
          {categories.map((c) => (
            <Field key={c.id} label={`${c.name} (%)`} inputMode="decimal" disabled={!canEdit} value={v[c.id] ?? ''} placeholder={`${values['commission.default_rate']} (default)`}
              onChange={(e) => { const n = e.target.value.replace(/[^\d.]/g, ''); const next = { ...v }; if (n === '') delete next[c.id]; else next[c.id] = Number(n); set(r.key, next); }} />
          ))}
        </div>
      );
    }
    if (r.key === 'warehouse.choice_mode' || r.key === 'delivery.fee_mode') {
      const opts = r.key === 'warehouse.choice_mode' ? [['nearest', 'Nearest warehouse (customer province first)'], ['most_stock', 'Warehouse with the most stock']] : [['per_order', 'One fee for the whole order'], ['per_vendor', 'One fee for each vendor parcel']];
      return <Field as="select" label={r.label} value={v ?? ''} disabled={!canEdit} onChange={(e) => set(r.key, e.target.value)} hint={r.description}>{opts.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</Field>;
    }
    if (r.key === 'retail_point.reminder_days') return <ListInput label={r.label} disabled={!canEdit} value={v} sep="," parse={Number} hint="Days after the parcel is ready, separated by commas. Example: 1, 4, 6" onChange={(x) => set(r.key, x)} />;
    if (r.key === 'warehouse.adjustment_reasons') return <ListInput as="textarea" label={r.label} disabled={!canEdit} value={v} sep={'\n'} hint="One reason per line. Keep “Other”." onChange={(x) => set(r.key, x)} />;
    if (r.key === 'delivery.weight_bands') return <BandsEditor value={v} onChange={(x) => set(r.key, x)} disabled={!canEdit} />;
    if (r.type === 'boolean') return <Switch checked={Boolean(v)} onChange={(x) => set(r.key, x)} label={r.label} description={r.description} disabled={!canEdit} />;
    if (r.type === 'json') return <Field as="textarea" rows={3} label={r.label} value={JSON.stringify(v)} disabled hint="Edited by developers for now." />;
    if (r.type === 'text') return <Field label={r.label} value={v ?? ''} disabled={!canEdit} onChange={(e) => set(r.key, e.target.value)} hint={r.description} />;
    return <Field label={r.label} inputMode="decimal" disabled={!canEdit} value={String(v ?? '')} onChange={(e) => set(r.key, e.target.value === '' ? '' : Number(e.target.value.replace(/[^\d.]/g, '')))} hint={r.description} />;
  };

  return (
    <PortalPage
      title="Commercial settings"
      description={canEdit ? 'Money rules used across Martify. Every change is recorded in the audit log.' : 'You can view these settings. Finance or a Super Admin can change them.'}
      actions={canEdit && <Button icon="save" loading={busy === 'save'} disabled={!changed.length} onClick={save}>{changed.length ? `Save ${changed.length} change${changed.length === 1 ? '' : 's'}` : 'No changes'}</Button>}
    >
      {GROUPS.map(([g, title, desc]) => {
        const list = rows.filter((r) => r.group === g);
        if (!list.length) return null;
        return (
          <section key={g} className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md">
            <div><h2 className="font-title text-title-md text-on-surface">{title}</h2><p className="font-body text-body-sm text-logo-slate">{desc}</p></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              {list.map((r) => (
                <div key={r.key} className={['commission.category_rates', 'delivery.weight_bands', 'warehouse.province_proximity'].includes(r.key) ? 'md:col-span-2 space-y-xs' : ''}>
                  {['commission.category_rates', 'delivery.weight_bands'].includes(r.key) && <p className="font-label text-label text-logo-slate">{r.label}</p>}
                  {input(r)}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </PortalPage>
  );
}
