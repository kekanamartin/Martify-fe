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
import { assignRouteDriver, confirmRouteLoad, getRoutes } from '../../services/opsApi';
import { plural } from '../../utils/format';

/** Route allocation (Stitch "Retail Point & Delivery Route Allocation"): driver and van per route, then load and seal. */
export default function DcRouteAllocationPage() {
  usePageTitle('Route Allocation');
  const { data, reload } = useAsync(() => getRoutes(), []);
  const [run, busy] = useAction();
  const [loadFor, setLoadFor] = useState(null);
  const [seal, setSeal] = useState('');
  const count = (r) => r.chutes.reduce((s, id) => { const c = data.chutes.find((x) => x.id === id); return s + c.filled + (c.staged ?? 0); }, 0);

  return (
    <PortalPage title="Route allocation" description="Drivers are Shipday delivery partners. A route can only be loaded once it has a driver and parcels.">
      {!data ? <Skeleton className="h-96" /> : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {data.routes.map((r) => {
            const planning = r.status === 'Planning';
            return (
              <li key={r.id} className="bg-surface border border-border rounded-md p-lg space-y-md">
                <div className="flex items-start justify-between gap-sm">
                  <div><h2 className="font-title text-title-md text-on-surface">{r.name}</h2><p className="font-label text-label text-logo-slate tabular-nums">{r.id} · {r.chutes.join(', ') || 'no chutes'} · {plural(count(r), 'parcel')}</p></div>
                  <StatusBadge status={r.status} size="sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  <Field as="select" label="Driver" value={r.driverId ?? ''} disabled={!planning || busy === r.id} onChange={async (e) => { if (await run(r.id, () => assignRouteDriver(r.id, e.target.value, r.van))) reload(); }}>
                    <option value="">Choose a driver</option>
                    {data.drivers.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.vehicle}</option>)}
                  </Field>
                  <Field label="Vehicle registration" defaultValue={r.van ?? ''} disabled={!planning} key={`${r.id}-${r.van}`} onBlur={async (e) => { if (e.target.value.trim() && e.target.value.trim().toUpperCase() !== r.van && await run(r.id, () => assignRouteDriver(r.id, r.driverId, e.target.value))) reload(); }} />
                </div>
                {planning && <Button block icon="lock" disabled={!r.driverId || !count(r)} onClick={() => { setLoadFor(r); setSeal(''); }}>Confirm load & seal</Button>}
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={Boolean(loadFor)} onClose={() => setLoadFor(null)} title={`Seal ${loadFor?.name ?? ''}`} size="sm">
        {loadFor && (
          <form noValidate className="space-y-lg" onSubmit={async (e) => { e.preventDefault(); if (await run('seal', () => confirmRouteLoad(loadFor.id, seal), (m) => `Loaded and sealed. Manifest ${m.id} created.`)) { setLoadFor(null); reload(); } }}>
            <p className="font-body text-body-sm">{plural(count(loadFor), 'parcel')} from {loadFor.chutes.join(', ')}. Close the van and scan the seal.</p>
            <Field label="Seal number" placeholder="SEAL-30420" value={seal} onChange={(e) => setSeal(e.target.value.toUpperCase())} autoFocus />
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setLoadFor(null)}>Cancel</Button><Button type="submit" loading={busy === 'seal'}>Confirm load</Button></div>
          </form>
        )}
      </Modal>
    </PortalPage>
  );
}
