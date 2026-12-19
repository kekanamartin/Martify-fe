import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getFulfilmentOrders, packOrder } from '../../services/opsApi';
import { CARTONS } from '../../data/mockOps';
import { cx } from '../../utils/format';

/**
 * Pack station (Stitch "Pack Station"): choose a box, weigh, print the label. Retail Point
 * parcels are limited to 20 kg (BUILD_PLAN default), so oversize boxes are refused for them.
 */
export default function WarehousePackingPage() {
  usePageTitle('Packing');
  const { data, reload } = useAsync(() => getFulfilmentOrders(), []);
  const ready = (data ?? []).filter((o) => o.status === 'Picked');
  const [selected, setSelected] = useState(null);
  const order = ready.find((o) => o.id === selected) ?? ready[0];
  const [form, setForm] = useState({ carton: 'S', weightKg: '' });
  const [label, setLabel] = useState(null);
  const [run, busy] = useAction();

  const pack = async (e) => {
    e.preventDefault();
    const res = await run('pack', () => packOrder(order.id, form), (o) => `Packed as ${o.parcelId}. Label sent to the printer.`);
    if (res) { setLabel(res); setForm({ carton: 'S', weightKg: '' }); setSelected(null); reload(); }
  };

  return (
    <PortalPage title="Packing" description="Pack station 2 · Bheki Ngcobo">
      {!data ? <Skeleton className="h-96" /> : (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-xl items-start">
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Totes to pack ({ready.length})</h2>
            <ul className="divide-y divide-border">
              {ready.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => setSelected(o.id)} aria-pressed={o.id === order?.id} className={cx('w-full text-left px-lg py-md font-body text-body-sm hover:bg-muted', o.id === order?.id && 'bg-muted')}>
                    <span className="block text-on-surface tabular-nums">{o.tote} · {o.id}</span>
                    <span className="block text-logo-slate">{o.qty} × {o.name}</span>
                  </button>
                </li>
              ))}
              {!ready.length && <li className="px-lg py-md font-body text-body-sm text-logo-slate">No picked orders waiting.</li>}
            </ul>
          </section>

          <div className="space-y-lg">
            {order ? (
              <form onSubmit={pack} noValidate className="bg-surface border-2 border-primary rounded-md p-lg sm:p-xl space-y-lg">
                <div>
                  <p className="font-label text-label text-logo-slate">Tote {order.tote} · {order.channel} to {order.destination}</p>
                  <h2 className="font-title text-title-md text-on-surface">{order.qty} × {order.name}</h2>
                  <p className="font-label text-label text-logo-slate tabular-nums">{order.sku} · order {order.id}</p>
                </div>
                <fieldset>
                  <legend className="font-label text-label text-logo-slate mb-xs">Box</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                    {CARTONS.map((c) => {
                      const blocked = order.channel === 'Retail Point' && c.id === 'XL';
                      return (
                        <label key={c.id} className={cx('flex items-center gap-sm rounded-md border p-md min-h-[56px] cursor-pointer', form.carton === c.id ? 'border-primary bg-muted' : 'border-border', blocked && 'opacity-50 cursor-not-allowed')}>
                          <input type="radio" name="carton" value={c.id} checked={form.carton === c.id} disabled={blocked} onChange={() => setForm({ ...form, carton: c.id })} className="accent-primary w-5 h-5" />
                          <span className="font-body text-body-sm">{c.label}<span className="block font-label text-label text-logo-slate">up to {c.maxKg} kg</span></span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <Field type="number" step="0.1" min="0" inputMode="decimal" label="Weight on the scale (kg)" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} className="sm:w-48" />
                <Button type="submit" size="lg" icon="print" loading={busy === 'pack'} block>Pack & print label</Button>
              </form>
            ) : (
              <section className="bg-surface border border-border rounded-md p-xl text-center space-y-md">
                <Icon name="task_alt" className="text-success text-[40px]" />
                <p className="font-body text-body">Everything is packed.</p>
                <Button variant="secondary" to="/warehouse/dispatch">Go to dispatch</Button>
              </section>
            )}
            {label && (
              <section className="bg-surface border border-border rounded-md p-lg flex items-center gap-lg animate-fade-in" aria-live="polite">
                <Icon name="label" className="text-primary text-[32px]" />
                <div className="flex-1"><p className="font-body text-body-medium tabular-nums">{label.parcelId}</p><p className="font-label text-label text-logo-slate">{label.weightKg} kg · {label.channel} · {label.destination}</p></div>
                <Button size="sm" variant="ghost" icon="print" onClick={() => window.print()}>Reprint</Button>
              </section>
            )}
          </div>
        </div>
      )}
    </PortalPage>
  );
}
