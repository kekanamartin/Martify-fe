import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import { getRoutes, setRouteChutes } from '../../services/opsApi';

/**
 * Shipment allocation (Stitch "Shipment & Carrier Allocation"): each chute's parcels go either
 * to Retail Points or to home delivery. Here each chute is put on today's route.
 */
export default function DcShipmentAllocationPage() {
  usePageTitle('Shipment Allocation');
  const { data, reload } = useAsync(() => getRoutes(), []);
  const [run, busy] = useAction();
  const routeOf = (chuteId) => data?.routes.find((r) => r.chutes.includes(chuteId));

  const move = async (chuteId, routeId) => {
    const r = data.routes.find((x) => x.id === routeId);
    if (await run(chuteId, () => setRouteChutes(routeId, [...r.chutes, chuteId]), `${chuteId} moved to ${r.name}.`)) reload();
  };

  return (
    <PortalPage title="Shipment allocation" description="Choose which route carries each chute. Routes that are already loaded can't change.">
      {!data ? <Skeleton className="h-96" /> : (
        <div className="bg-surface border border-border rounded-md overflow-x-auto">
          <table className="w-full min-w-[720px] text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr>{['Chute', 'Destination', 'Type', 'Parcels', 'Route'].map((h) => <th key={h} scope="col" className="px-lg py-md font-normal">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {data.chutes.filter((c) => c.type !== 'Returns').map((c) => {
                const route = routeOf(c.id);
                const locked = route && route.status !== 'Planning';
                const options = data.routes.filter((r) => r.status === 'Planning' && (c.type === 'Retail Point' ? r.id.includes('-RP-') : !r.id.includes('-RP-')));
                return (
                  <tr key={c.id}>
                    <td className="px-lg py-sm tabular-nums text-on-surface">{c.id}</td>
                    <td className="px-lg py-sm">{c.destination}</td>
                    <td className="px-lg py-sm"><Badge tone={c.type === 'Retail Point' ? 'info' : 'outline'} size="sm">{c.type}</Badge></td>
                    <td className="px-lg py-sm tabular-nums">{c.filled + (c.staged ?? 0)}</td>
                    <td className="px-lg py-sm">
                      {locked ? <span>{route.name} <Badge size="sm" tone="success">{route.status}</Badge></span> : (
                        <select aria-label={`Route for ${c.id}`} value={route?.id ?? ''} disabled={busy === c.id} onChange={(e) => move(c.id, e.target.value)} className="h-11 w-full max-w-xs rounded-md border border-border bg-surface px-sm">
                          {!route && <option value="">Not on a route</option>}
                          {options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </PortalPage>
  );
}
