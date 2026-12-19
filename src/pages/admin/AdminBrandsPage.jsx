import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { createBrand, deleteBrand, getBrands, setBrandStatus } from '../../services/adminLive';
import { plural } from '../../utils/format';

const LABEL = { APPROVED: 'Approved', PENDING: 'Pending review', REJECTED: 'Rejected' };

/** Brands (Stitch "Admin Brands"). Brands typed in by vendors wait here for review. */
export default function AdminBrandsPage() {
  usePageTitle('Brands');
  const { data, loading, reload } = useAsync(() => getBrands(), []);
  const [run, busy] = useAction();
  const [form, setForm] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (await run('save', () => createBrand(form.name), 'Brand added.')) {
      setForm(null);
      reload();
    }
  };
  const act = async (key, fn, msg) => { if (await run(key, fn, msg)) reload(); };

  return (
    <PortalPage title="Brands" description="Brands shown on product pages and in search filters. New brands from vendors wait for review." actions={<Button icon="add" onClick={() => setForm({ name: '' })}>Add brand</Button>}>
      {loading ? <Skeleton className="h-48" /> : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-md">
          {data.map((b, i) => (
            <li key={b.id} className="stagger-item bg-surface border border-border rounded-md p-lg flex flex-col gap-md" style={{ '--i': i }}>
              <div className="flex items-center gap-md">
                <span className="w-12 h-12 rounded-full bg-muted inline-flex items-center justify-center font-display text-title-md text-primary shrink-0">{b.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-body text-body-medium text-on-surface truncate">{b.name}</p>
                  <p className="font-label text-label text-logo-slate">{b.vendor ? `Added by ${b.vendor.name}` : 'Martify'} · {plural(b.productCount, 'product')}</p>
                </div>
                <StatusBadge status={LABEL[b.status]} size="sm" />
              </div>
              <div className="flex flex-wrap gap-xs">
                {b.status !== 'APPROVED' && <Button size="sm" variant="secondary" loading={busy === `a${b.id}`} onClick={() => act(`a${b.id}`, () => setBrandStatus(b.id, 'APPROVED'), 'Brand approved.')}>Approve</Button>}
                {b.status !== 'REJECTED' && <Button size="sm" variant="ghost" loading={busy === `r${b.id}`} onClick={() => act(`r${b.id}`, () => setBrandStatus(b.id, 'REJECTED'), 'Brand rejected.')}>Reject</Button>}
                {b.productCount === 0 && <Button size="sm" variant="ghost" loading={busy === `d${b.id}`} onClick={() => act(`d${b.id}`, () => deleteBrand(b.id), 'Brand deleted.')}>Delete</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title="Add a brand" size="sm">
        {form && (
          <form onSubmit={save} noValidate className="space-y-lg">
            <Field label="Brand name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy === 'save'}>Add</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
