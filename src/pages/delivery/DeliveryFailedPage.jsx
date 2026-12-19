import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getStop, getStops, reportFailedDelivery } from '../../services/opsApi';
import { FAILED_REASONS } from '../../data/mockOps';
import { cx } from '../../utils/format';

/** Failed delivery (Stitch "Log Failed Delivery Reason"): the reason shows on the customer's tracking page. */
export default function DeliveryFailedPage() {
  usePageTitle('Failed Delivery');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: stop, loading } = useAsync(async () => {
    const id = params.get('parcel') ?? (await getStops()).find((s) => s.status === 'Out for delivery')?.parcel;
    return id ? getStop(id) : null;
  }, [params]);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [run, busy] = useAction();

  if (loading && !stop) return <PortalPage title="Can't deliver"><Skeleton className="h-96" /></PortalPage>;
  if (!stop || stop.status !== 'Out for delivery') return <PortalPage title="Can't deliver"><p className="font-body text-body text-logo-slate">No open stop. <Button variant="ghost" to="/delivery">Back to stops</Button></p></PortalPage>;

  return (
    <PortalPage title="Can't deliver" description={`Stop ${stop.stop} · ${stop.recipient} · ${stop.parcel}`} width="max-w-5xl">
      <form noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg"
        onSubmit={async (e) => { e.preventDefault(); if (await run('fail', () => reportFailedDelivery(stop.parcel, { reason, note, photo: photo?.name }), 'Reported. Martify and the customer are notified.')) navigate('/delivery'); }}>
        <fieldset><legend className="font-label text-label text-logo-slate mb-xs">What happened?</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            {FAILED_REASONS.map((r) => (
              <label key={r} className={cx('flex items-center gap-sm rounded-md border p-md min-h-[56px] cursor-pointer', reason === r ? 'border-primary bg-muted' : 'border-border')}>
                <input type="radio" name="reason" className="accent-primary w-5 h-5" checked={reason === r} onChange={() => setReason(r)} /><span className="font-body text-body-sm">{r}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field as="textarea" rows={3} label={reason && reason !== 'Customer not home' ? 'Note for support' : 'Note (optional)'} value={note} onChange={(e) => setNote(e.target.value)} />
        <label className="flex items-center gap-md rounded-md border-2 border-dashed border-border p-md min-h-[56px] cursor-pointer hover:bg-muted">
          <Icon name={photo ? 'check_circle' : 'photo_camera'} className={photo ? 'text-success' : 'text-logo-slate'} /><span className="font-body text-body-sm">{photo ? photo.name : 'Add a photo (optional)'}</span>
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
        <Button type="submit" size="lg" block variant="danger" disabled={!reason} loading={busy === 'fail'}>Report failed delivery</Button>
      </form>
    </PortalPage>
  );
}
