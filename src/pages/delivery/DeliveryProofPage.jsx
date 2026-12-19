import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import SignaturePad from '../../components/ops/SignaturePad';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getStop, getStops, submitProofOfDelivery } from '../../services/opsApi';

/**
 * Proof of delivery (Stitch "Proof of Delivery"): recipient name, signature and a photo,
 * with date, time and location (planning doc 2.8). Location is asked for only on submit.
 */
export default function DeliveryProofPage() {
  usePageTitle('Proof of Delivery');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: stop, loading } = useAsync(async () => {
    const id = params.get('parcel') ?? (await getStops()).find((s) => s.status === 'Out for delivery' && s.scannedAt)?.parcel;
    return id ? getStop(id) : null;
  }, [params]);
  const [receivedBy, setReceivedBy] = useState('');
  const [signature, setSignature] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [run, busy] = useAction();

  const location = () => new Promise((resolve) => {
    if (!navigator.geolocation) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition((p) => resolve(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`), () => resolve(null), { timeout: 5000 });
  });
  const submit = async (e) => {
    e.preventDefault();
    const res = await run('pod', async () => submitProofOfDelivery(stop.parcel, { receivedBy, signature, photo: photo?.name, location: await location() }), 'Delivered. The customer gets a confirmation.');
    if (res) navigate('/delivery');
  };

  if (loading && !stop) return <PortalPage title="Proof of delivery"><Skeleton className="h-96" /></PortalPage>;
  if (!stop || stop.status !== 'Out for delivery') return <PortalPage title="Proof of delivery"><p className="font-body text-body text-logo-slate">No open stop. <Button variant="ghost" to="/delivery">Back to stops</Button></p></PortalPage>;
  if (!stop.scannedAt) return <PortalPage title="Proof of delivery"><p className="font-body text-body">Scan the parcel at the door first. <Button variant="secondary" to={`/delivery/parcel?parcel=${stop.parcel}`}>Scan parcel</Button></p></PortalPage>;

  return (
    <PortalPage title="Proof of delivery" description={`Stop ${stop.stop} · ${stop.parcel} · ${stop.address}`} width="max-w-5xl">
      <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        <Field label="Received by" placeholder={stop.recipient} value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} hint="If someone else accepts it (security, a neighbour), enter their name." />
        <SignaturePad label="Recipient's signature" onChange={setSignature} />
        <div className="space-y-xs">
          <span className="block font-label text-label text-logo-slate">Photo of the parcel at the door</span>
          <label className="flex items-center gap-md rounded-md border-2 border-dashed border-secondary p-lg min-h-[72px] cursor-pointer hover:bg-muted">
            <Icon name={photo ? 'check_circle' : 'photo_camera'} className={photo ? 'text-success' : 'text-primary'} />
            <span className="font-body text-body-sm">{photo ? photo.name : 'Take a photo'}</span>
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <p className="font-label text-label text-logo-slate">Date, time and your location are recorded when you submit.</p>
        <Button type="submit" size="lg" block icon="task_alt" loading={busy === 'pod'}>Mark delivered</Button>
      </form>
    </PortalPage>
  );
}
