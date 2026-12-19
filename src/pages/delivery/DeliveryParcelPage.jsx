import { useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import DetailList from '../../components/portal/DetailList';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getStop, getStops, scanAtDoor } from '../../services/opsApi';

/** Stop detail & door scan (Stitch "Parcel Detail & Handoff Scan"). Defaults to the next open stop. */
export default function DeliveryParcelPage() {
  usePageTitle('Parcel Detail');
  const [params] = useSearchParams();
  const { data: stop, loading, reload } = useAsync(async () => {
    const id = params.get('parcel') ?? (await getStops()).find((s) => s.status === 'Out for delivery')?.parcel;
    return id ? getStop(id) : null;
  }, [params]);

  if (loading && !stop) return <PortalPage title="Parcel"><Skeleton className="h-96" /></PortalPage>;
  if (!stop || stop.status !== 'Out for delivery') return <PortalPage title="Parcel"><p className="font-body text-body text-logo-slate">No open stop. <Button variant="ghost" to="/delivery">Back to stops</Button></p></PortalPage>;

  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.address)}`;
  return (
    <PortalPage title={`Stop ${stop.stop}: ${stop.recipient}`} description={stop.parcel} width="max-w-5xl">
      <section className="bg-surface border border-border rounded-md p-lg space-y-md">
        <DetailList items={[['Address', stop.address], ['Time window', stop.window], ['Phone', stop.phone], ['Order', stop.orderId]]} />
        {stop.instructions && <p className="flex items-start gap-sm rounded-md bg-muted p-md font-body text-body-sm"><Icon name="info" className="text-primary shrink-0" />{stop.instructions}</p>}
        <div className="grid grid-cols-2 gap-sm">
          <Button variant="secondary" icon="directions" href={maps} target="_blank" rel="noreferrer">Directions</Button>
          <Button variant="secondary" icon="call" href={`tel:${stop.phone.replace(/[^\d+]/g, '')}`}>Call</Button>
        </div>
      </section>
      <section className="bg-surface border-2 border-primary rounded-md p-lg space-y-md">
        {stop.scannedAt ? (
          <>
            <p className="flex items-center gap-sm text-success font-body text-body-medium"><Icon name="check_circle" />Parcel scanned at the door</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <Button size="lg" icon="draw" to={`/delivery/proof?parcel=${stop.parcel}`}>Proof of delivery</Button>
              <Button size="lg" variant="secondary" icon="report_problem" to={`/delivery/failed?parcel=${stop.parcel}`}>Can't deliver</Button>
            </div>
          </>
        ) : (
          <>
            <ScanBox label="Scan the parcel label at the door" onScan={async (c) => { await scanAtDoor(stop.parcel, c); reload(); return null; }} samples={[stop.parcel]} />
            <Button variant="ghost" icon="report_problem" to={`/delivery/failed?parcel=${stop.parcel}`}>Can't deliver</Button>
          </>
        )}
      </section>
    </PortalPage>
  );
}
