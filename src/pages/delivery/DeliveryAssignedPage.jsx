import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getDriver, getStops } from '../../services/opsApi';

/** Today's stops (Stitch "Assigned Parcels"), phone-first with big tap targets. Routes come from the DC via Shipday. */
export default function DeliveryAssignedPage() {
  usePageTitle('Assigned Parcels');
  const { data } = useAsync(() => Promise.all([getDriver(), getStops()]), []);
  const [driver, stops] = data ?? [];
  const left = stops?.filter((s) => s.status === 'Out for delivery').length ?? 0;
  return (
    <PortalPage title="Today's stops" description={driver && `${driver.route} · ${driver.zone} · ${driver.vehicle}`}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <p className="font-body text-body tabular-nums">{left} of {stops.length} stops left</p>
          <ol className="space-y-sm">
            {stops.map((s) => {
              const open = s.status === 'Out for delivery';
              return (
                <li key={s.parcel}>
                  <Link to={open ? `/delivery/parcel?parcel=${s.parcel}` : '#'} aria-disabled={!open} onClick={(e) => !open && e.preventDefault()}
                    className={`flex items-center gap-md rounded-md border p-lg min-h-[72px] ${open ? 'bg-surface border-border hover:border-primary' : 'bg-muted/50 border-transparent opacity-70'}`}>
                    <span className="w-10 h-10 rounded-full bg-primary text-on-primary inline-flex items-center justify-center font-title shrink-0 tabular-nums">{s.stop}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-body text-body-medium text-on-surface truncate">{s.recipient}</span>
                      <span className="block font-body text-body-sm text-logo-slate truncate">{s.address}</span>
                      <span className="block font-label text-label text-logo-slate tabular-nums">{s.window} · {s.parcel}</span>
                    </span>
                    <StatusBadge status={s.status} size="sm" />
                    {open && <Icon name="chevron_right" className="text-logo-slate" />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </PortalPage>
  );
}
