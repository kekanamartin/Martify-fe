import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { adjustStock, getVendorProducts } from '../../services/vendorApi';
import { useToast } from '../../context/ToastContext';
import { WAREHOUSE_FEES } from '../../data/mockVendorPortal';

const REASONS = ['Stock count correction', 'New stock received', 'Damaged or written off', 'Used for display or demo'];

/**
 * Vendor › Inventory (Stitch "Inventory Management"). Stock is held in two places:
 * at the vendor (they adjust it here) and in the Martify warehouse (changed only by
 * warehouse scans). "Reserved" is stock in unpaid or unpacked orders.
 */
export default function VendorInventoryPage() {
  usePageTitle('Inventory');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getVendorProducts(), []);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({ delta: '', reason: REASONS[0] });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const live = (data ?? []).filter((p) => p.status !== 'Draft');

  const openAdjust = (p) => { setEdit(p); setForm({ delta: '', reason: REASONS[0] }); setErr(''); };
  const save = async (e) => {
    e.preventDefault();
    const n = parseInt(form.delta, 10);
    if (!n) { setErr('Enter a number, for example 5 or -2.'); return; }
    setBusy(true);
    try {
      await adjustStock(edit.id, n, form.reason);
      toast(`Stock for ${edit.name} updated.`);
      setEdit(null);
      reload();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalPage title="Inventory" description="Stock at your premises and in the Martify warehouse." actions={<Button icon="local_shipping" to="/vendor/send-stock">Send stock to Martify</Button>}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-lg">
        {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard index={0} icon="storefront" label="At your premises" value={live.reduce((s, p) => s + p.vendorStock, 0)} hint="units" />
            <StatCard index={1} icon="warehouse" label="In Martify warehouse" value={live.reduce((s, p) => s + p.warehouseStock, 0)} hint="units" />
            <StatCard index={2} icon="lock_clock" label="Reserved in orders" value={live.reduce((s, p) => s + p.reserved, 0)} hint="units" />
            <StatCard index={3} icon="warning" label="Low stock" value={live.filter((p) => p.lowStock).length} hint="products" />
          </>
        )}
      </div>

      <p className="font-body text-body-sm text-logo-slate">Warehouse storage is free for {WAREHOUSE_FEES.freeStorageDays} days per unit, then R{WAREHOUSE_FEES.storagePerItemWeek} per item per week.</p>

      {loading ? <Skeleton className="h-64" /> : (
        <div className="bg-surface border border-border rounded-md overflow-x-auto">
          <table className="w-full min-w-[640px] text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>
                <th scope="col" className="px-lg py-md font-normal">Product</th>
                <th scope="col" className="px-lg py-md font-normal text-right">Your premises</th>
                <th scope="col" className="px-lg py-md font-normal text-right">Warehouse</th>
                <th scope="col" className="px-lg py-md font-normal text-right">Reserved</th>
                <th scope="col" className="px-lg py-md font-normal text-right">Available</th>
                <th scope="col" className="px-lg py-md font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {live.map((p) => (
                <tr key={p.id}>
                  <td className="px-lg py-md">
                    <p className="text-on-surface font-medium">{p.name}</p>
                    <p className="font-label text-label text-logo-slate">{p.sku} · alert at {p.lowStockAt}</p>
                  </td>
                  <td className="px-lg py-md text-right tabular-nums">{p.vendorStock}</td>
                  <td className="px-lg py-md text-right tabular-nums">{p.warehouseStock}</td>
                  <td className="px-lg py-md text-right tabular-nums text-logo-slate">{p.reserved}</td>
                  <td className="px-lg py-md text-right tabular-nums">
                    <span className="font-medium">{p.available}</span>
                    {p.lowStock && <Badge tone="danger" size="sm" className="ml-sm">Low</Badge>}
                  </td>
                  <td className="px-lg py-md text-right whitespace-nowrap">
                    <Button size="sm" variant="secondary" onClick={() => openAdjust(p)}>Adjust</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} title={edit ? `Adjust stock: ${edit.name}` : ''} size="sm">
        {edit && (
          <form onSubmit={save} className="space-y-lg" noValidate>
            <p className="font-body text-body-sm text-logo-slate">This changes stock at your premises only (now {edit.vendorStock}). Warehouse stock changes when the warehouse scans it.</p>
            <Field label="Change (use − to remove)" inputMode="numeric" placeholder="e.g. 5 or -2" value={form.delta} onChange={(e) => setForm({ ...form, delta: e.target.value })} error={err} autoFocus />
            <Field as="select" label="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </Field>
            <div className="flex justify-end gap-sm">
              <Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button>
              <Button type="submit" loading={busy}>Save</Button>
            </div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
