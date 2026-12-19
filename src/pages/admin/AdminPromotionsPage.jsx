import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import StatusBadge from '../../components/portal/StatusBadge';
import ReasonModal from '../../components/portal/ReasonModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { decideProposal, getPromotions, saveCoupon, toggleAdminCoupon } from '../../services/adminApi';
import { adminVendors } from '../../data/mockAdmin';
import { discountPercent, formatDate, formatRand } from '../../utils/format';

const REJECT = ['Discount too small to feature', 'Clashes with another campaign', 'Stock too low for the deal', 'Price was raised before the deal'];

/** Promotions & coupons (Stitch "Promotions & Coupons"). Every coupon records who funds the discount. */
export default function AdminPromotionsPage() {
  usePageTitle('Promotions & Coupons');
  const { data, loading, reload } = useAsync(() => getPromotions(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const awaiting = (data?.proposals ?? []).filter((p) => p.status === 'Awaiting Martify approval');

  const save = async (e) => {
    e.preventDefault();
    if (await run('save', () => saveCoupon({ ...form, value: Number(form.value), minSpend: Number(form.minSpend) || 0, limit: Number(form.limit) || 0 }), 'Coupon created.')) { setForm(null); reload(); }
  };

  const columns = [
    { key: 'code', header: 'Code', render: (c) => <code className="font-body text-body-medium text-primary tracking-wider">{c.code}</code> },
    { key: 'description', header: 'Discount', render: (c) => <span className="text-logo-slate">{c.description}</span> },
    { key: 'fundedBy', header: 'Funded by', render: (c) => <Badge tone={c.fundedBy === 'Martify' ? 'primary' : 'outline'} size="sm">{c.fundedBy}</Badge> },
    { key: 'used', header: 'Used', align: 'right', render: (c) => `${c.used}${c.limit ? ` / ${c.limit}` : ''}` },
    { key: 'endsAt', header: 'Ends', render: (c) => <span className="tabular-nums">{formatDate(c.endsAt)}</span> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} size="sm" /> },
    { key: 'act', header: '', sort: false, render: (c) => c.status !== 'Expired' && <Button size="sm" variant="ghost" loading={busy === c.code} onClick={async () => { if (await run(c.code, () => toggleAdminCoupon(c.code))) reload(); }}>{c.status === 'Active' ? 'Pause' : 'Resume'}</Button> },
  ];

  return (
    <PortalPage title="Promotions & coupons" description="Vendor deal proposals and store-wide coupon codes." actions={<Button icon="add" onClick={() => setForm({ code: '', description: '', type: 'percent', value: '', minSpend: '', limit: '', endsAt: '', fundedBy: 'Martify' })}>Create coupon</Button>}>
      <section className="space-y-md">
        <h2 className="font-title text-title-md text-on-surface">Deals awaiting approval ({awaiting.length})</h2>
        {loading ? <Skeleton className="h-32" /> : awaiting.length === 0 ? <p className="font-body text-body-sm text-logo-slate">No proposals waiting.</p> : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {awaiting.map((p) => (
              <li key={p.id} className="bg-surface border border-border rounded-md p-lg space-y-sm">
                <div className="flex items-center justify-between gap-sm"><Badge tone={p.type === 'One Day Only' ? 'promo' : 'primary'} size="sm">{p.type}</Badge><span className="font-label text-label text-logo-slate">{p.vendor}</span></div>
                <p className="font-body text-body-medium text-on-surface">{p.product}</p>
                <p className="font-body text-body-sm tabular-nums"><span className="text-tertiary">{formatRand(p.price)}</span> <s className="text-logo-slate">{formatRand(p.wasPrice)}</s> · {discountPercent(p.price, p.wasPrice)}% off · {formatDate(p.startsAt)} – {formatDate(p.endsAt)} · vendor funded</p>
                <div className="flex gap-sm">
                  <Button size="sm" loading={busy === p.id} onClick={async () => { if (await run(p.id, () => decideProposal(p.id, true), 'Deal approved. It goes live on its start date.')) reload(); }}>Approve</Button>
                  <Button size="sm" variant="secondary" onClick={() => setRejecting(p)}>Reject</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-md">
        <h2 className="font-title text-title-md text-on-surface">Coupons</h2>
        <DataTable columns={columns} rows={data?.coupons ?? []} loading={loading} rowKey={(c) => c.code} minWidth={860} searchText={(c) => `${c.code} ${c.description}`} searchPlaceholder="Code"
          filters={[{ value: 'all', label: 'All' }, { value: 'Active', label: 'Active', test: (c) => c.status === 'Active' }, { value: 'off', label: 'Paused & expired', test: (c) => c.status !== 'Active' }]} />
      </section>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Create a coupon" size="md">
        {form && (
          <form onSubmit={save} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <Field label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} autoFocus />
            <Field as="select" label="Funded by" value={form.fundedBy} onChange={(e) => setForm({ ...form, fundedBy: e.target.value })} hint="Recorded for settlement.">
              <option>Martify</option>
              {adminVendors.filter((v) => v.status === 'Approved').map((v) => <option key={v.id}>{v.name}</option>)}
            </Field>
            <Field label="Description shown to shoppers" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2" />
            <Field as="select" label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percent">Percentage off</option><option value="fixed">Rand amount off</option></Field>
            <Field label={form.type === 'percent' ? 'Discount (%)' : 'Discount (R)'} inputMode="decimal" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            <Field label="Minimum spend (R)" inputMode="decimal" value={form.minSpend} onChange={(e) => setForm({ ...form, minSpend: e.target.value })} />
            <Field label="Total uses (blank = no limit)" inputMode="numeric" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} />
            <Field type="date" label="Ends" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            <div className="sm:col-span-2 flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Create</Button></div>
          </form>
        )}
      </Modal>
      <ReasonModal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title="Reject this deal?" description="The vendor sees the reason and can propose again." options={REJECT} confirmLabel="Reject" busy={busy === 'rej'}
        onConfirm={async (r) => { if (await run('rej', () => decideProposal(rejecting.id, false, r), 'Vendor notified.')) { setRejecting(null); reload(); } }} />
    </PortalPage>
  );
}
