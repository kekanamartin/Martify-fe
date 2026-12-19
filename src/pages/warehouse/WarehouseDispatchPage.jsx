import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Skeleton from '../../components/ui/Skeleton';
import { dispatchManifest, getOutboundManifests } from '../../services/opsApi';
import { formatDateTime, plural } from '../../utils/format';

/** Outbound dispatch (Stitch "Outbound Dispatch & Manifests"): packed parcels leave for the DC on a manifest. */
export default function WarehouseDispatchPage() {
  usePageTitle('Dispatch');
  const { data, reload } = useAsync(() => getOutboundManifests(), []);
  const [run, busy] = useAction();
  const [confirm, setConfirm] = useState(null);
  const loadingManifest = data?.manifests.find((m) => m.status === 'Loading');

  return (
    <PortalPage title="Dispatch" description="Every parcel leaving the warehouse is listed on a manifest that the DC checks on arrival.">
      {!data ? <Skeleton className="h-96" /> : (
        <>
          {loadingManifest && (
            <section className="bg-surface border-2 border-primary rounded-md p-lg sm:p-xl space-y-md">
              <div className="flex flex-wrap items-start justify-between gap-md">
                <div>
                  <p className="font-label text-label text-logo-slate">Now loading · {loadingManifest.bay}</p>
                  <h2 className="font-title text-title-md text-on-surface tabular-nums">{loadingManifest.id} to {loadingManifest.to}</h2>
                  <p className="font-body text-body-sm text-logo-slate">Driver: {loadingManifest.driver} · cut-off {formatDateTime(loadingManifest.cutoff)}</p>
                </div>
                <Button size="lg" icon="local_shipping" disabled={!data.packed.length} onClick={() => setConfirm(loadingManifest)}>Close & dispatch ({data.packed.length})</Button>
              </div>
              <ul className="divide-y divide-border border-t border-border">
                {data.packed.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-sm py-sm font-body text-body-sm"><span className="tabular-nums text-on-surface">{o.parcelId}</span><span className="text-logo-slate">{o.id} · {o.weightKg} kg · {o.channel}: {o.destination}</span></li>)}
                {!data.packed.length && <li className="py-sm font-body text-body-sm text-logo-slate">No packed parcels yet.</li>}
              </ul>
            </section>
          )}
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Recent manifests</h2>
            <ul className="divide-y divide-border">
              {data.manifests.filter((m) => m.status !== 'Loading').map((m) => (
                <li key={m.id} className="flex flex-col sm:flex-row sm:items-center gap-sm px-lg py-md">
                  <div className="flex-1"><p className="font-body text-body-medium tabular-nums">{m.id}</p><p className="font-label text-label text-logo-slate">{plural(m.parcels.length, 'parcel')} · {m.driver} · left {formatDateTime(m.dispatchedAt)}</p></div>
                  <StatusBadge status={m.status} size="sm" />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <Modal open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Dispatch this manifest?" size="sm">
        {confirm && (
          <div className="space-y-lg">
            <p className="font-body text-body-sm">{plural(data.packed.length, 'parcel')} leave for {confirm.to}. Check the count against the van before you confirm. Customers get a tracking update.</p>
            <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button loading={busy === 'go'} onClick={async () => { if (await run('go', () => dispatchManifest(confirm.id), 'Manifest closed. Parcels are on their way to the DC.')) { setConfirm(null); reload(); } }}>Dispatch</Button></div>
          </div>
        )}
      </Modal>
    </PortalPage>
  );
}
