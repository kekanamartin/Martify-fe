import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import Pill from '../../components/ops/Pill';
import Section from '../../components/ops/Section';
import { driver } from '../../services/logisticsApi';
import { photoToBase64 } from '../../utils/image';
import { label } from '../../components/ops/status';
import { formatDateTime } from '../../utils/format';

/** One task: address, who to hand it to, the status buttons, proof of delivery and "could not deliver". */
export default function DeliveryTaskPage() {
  const { id } = useParams();
  usePageTitle('Task');
  const query = useAsync(() => driver.task(id), [id]);
  const [run, busy] = useAction();
  const [proof, setProof] = useState(false);
  const [fail, setFail] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const step = async (key, fn, msg) => { if (await run(key, fn, msg)) query.reload(); };

  const onPhoto = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setPhoto({ data: await photoToBase64(f), name: f.name }); setErrors((x) => ({ ...x, photo: undefined })); } catch (err) { setErrors((x) => ({ ...x, photo: err.message })); }
  };
  const complete = async (t) => {
    const err = {};
    if (t.toCustomer && name.trim().length < 2) err.name = 'Enter who received the parcel.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const ok = await run('complete', () => driver.complete(t.id, { ...(name.trim() ? { recipientName: name.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}), ...(photo ? { photo: photo.data } : {}) }), 'Delivery saved. Well done!');
    if (ok) { setProof(false); query.reload(); }
  };
  const failIt = async () => {
    if (reason.trim().length < 3) { setErrors({ reason: 'Say what went wrong (at least 3 letters).' }); return; }
    const ok = await run('fail', () => driver.fail(id, reason.trim()), 'Reported. The customer will be told.');
    if (ok) { setFail(false); setReason(''); setErrors({}); query.reload(); }
  };

  return (
    <PortalPage title="Task" crumbs={[{ label: 'My tasks', to: '/delivery' }, { label: 'Task' }]} width="max-w-3xl">
      <AsyncState query={query}>
        {(t) => {
          const closed = ['DELIVERED', 'ARRIVED', 'FAILED', 'CANCELLED'].includes(t.status);
          return (
            <div className="space-y-lg">
              <div className="flex flex-wrap items-center justify-between gap-md"><p className="font-title text-title-md">{t.trackingNumber}</p><Pill code={t.status} /></div>
              <Section title="Route">
                <p className="flex gap-sm font-body text-body"><Icon name="trip_origin" className="text-logo-slate" />From: {t.from}</p>
                <p className="flex gap-sm font-body text-body"><Icon name="location_on" className="text-primary" />To: {t.to}</p>
                <p className="font-label text-label text-logo-slate">{label(t.kind)} · {t.weightKg} kg · {t.packages} package(s) · attempt {t.attempt}</p>
              </Section>
              {t.recipient && (
                <Section title="Customer">
                  <p className="font-body text-body">{t.recipient.name ?? 'Customer'}</p>
                  <p className="font-body text-body">{t.recipient.address}</p>
                  {t.recipient.phone && <Button variant="secondary" icon="call" href={`tel:${t.recipient.phone}`}>{t.recipient.phone}</Button>}
                  {t.recipient.address && <a className="inline-flex items-center gap-xs font-body text-body-sm text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.recipient.address)}`}><Icon name="map" />Open in maps</a>}
                </Section>
              )}
              {t.failureReason && <p className="font-body text-body-sm text-error">Last problem: {t.failureReason}</p>}
              {t.pod && <Section title="Proof of delivery"><p className="font-body text-body-sm">{[t.pod.name ? `Received by ${t.pod.name}` : 'Delivered', formatDateTime(t.pod.at), t.pod.note].filter(Boolean).join(' · ')}</p></Section>}
              {!closed && (
                <div className="grid gap-md">
                  {['CREATED', 'ASSIGNED'].includes(t.status) && <Button size="lg" icon="inventory_2" loading={busy === 'pickup'} onClick={() => step('pickup', () => driver.pickup(t.id), 'Marked as picked up.')}>I have picked it up</Button>}
                  {t.status === 'PICKED_UP' && <Button size="lg" icon="two_wheeler" loading={busy === 'start'} onClick={() => step('start', () => driver.start(t.id), 'You are on the way.')}>I am on the way</Button>}
                  {['PICKED_UP', 'IN_TRANSIT'].includes(t.status) && <Button size="lg" icon="check_circle" onClick={() => setProof(true)}>{t.toCustomer ? 'Delivered: add proof' : 'Arrived: finish'}</Button>}
                  {['PICKED_UP', 'IN_TRANSIT'].includes(t.status) && <Button size="lg" variant="danger" icon="report" onClick={() => setFail(true)}>I could not deliver</Button>}
                </div>
              )}
              <Modal open={proof} onClose={() => setProof(false)} title={t.toCustomer ? 'Proof of delivery' : 'Finish this leg'} size="md">
                <div className="space-y-md">
                  {t.toCustomer && <Field label="Who received the parcel?" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="off" />}
                  <Field label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
                  <div className="space-y-xs">
                    <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPhoto} aria-label="Take a photo" />
                    <Button type="button" variant="secondary" size="lg" icon="photo_camera" onClick={() => fileRef.current?.click()}>{photo ? 'Take the photo again' : 'Take a photo (optional)'}</Button>
                    {photo && <p className="font-label text-label text-success">Photo ready: {photo.name}</p>}
                    {errors.photo && <p role="alert" className="font-label text-label text-error">{errors.photo}</p>}
                  </div>
                  <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setProof(false)}>Cancel</Button><Button size="lg" loading={busy === 'complete'} onClick={() => complete(t)}>Save delivery</Button></div>
                </div>
              </Modal>
              <Modal open={fail} onClose={() => setFail(false)} title="Why could you not deliver?" size="sm">
                <div className="space-y-md">
                  <Field as="textarea" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} maxLength={300} inputClassName="min-h-[100px]" placeholder="For example: nobody was home" />
                  <div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setFail(false)}>Back</Button><Button variant="danger" loading={busy === 'fail'} onClick={failIt}>Report problem</Button></div>
                </div>
              </Modal>
            </div>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
