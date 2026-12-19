import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import StatusBadge from '../../components/portal/StatusBadge';
import Skeleton from '../../components/ui/Skeleton';
import { checkInParcel, getRpParcels } from '../../services/opsApi';

/**
 * Incoming parcels (Stitch "Incoming Parcels Check-In"): scan each parcel off the DC van.
 * It gets a shelf and the customer is told it's ready (day 1 notice).
 */
export default function RetailIncomingPage() {
  usePageTitle('Incoming Parcels');
  const { data, reload } = useAsync(() => getRpParcels(), []);
  const expected = (data ?? []).filter((p) => p.status === 'On the way');
  const onScan = async (code) => {
    const p = await checkInParcel(code);
    reload();
    return `Put it on shelf ${p.shelf}. ${p.customer} has been told it's ready.`;
  };
  return (
    <PortalPage title="Incoming parcels" description="Scan each parcel as the DC driver hands it over.">
      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
        <ScanBox label="Scan parcel" onScan={onScan} samples={expected.map((p) => p.id)} />
      </section>
      <section className="bg-surface border border-border rounded-md">
        <h2 className="font-title text-title-md px-lg py-md border-b border-border">Expected today ({expected.length})</h2>
        {!data ? <Skeleton className="h-24 m-lg" /> : (
          <ul className="divide-y divide-border">
            {expected.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-sm px-lg py-md"><div><p className="font-body text-body-medium tabular-nums">{p.id}</p><p className="font-label text-label text-logo-slate">{p.orderId} · {p.customer} · {p.manifest}</p></div><StatusBadge status={p.status} size="sm" /></li>)}
            {!expected.length && <li className="px-lg py-md font-body text-body-sm text-logo-slate">Everything on today's delivery is checked in.</li>}
          </ul>
        )}
      </section>
    </PortalPage>
  );
}
