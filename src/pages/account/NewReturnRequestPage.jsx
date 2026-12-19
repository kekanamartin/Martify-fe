import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { createReturn, getReturnableItems } from '../../services/accountApi';
import { ITEM_CONDITIONS, RETURN_REASONS } from '../../data/mockAccount';
import { retailPoints } from '../../data/mockRetailPoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cx, formatDate, formatRand } from '../../utils/format';

const card = 'bg-surface border border-border rounded-md p-lg sm:p-xl';
const MAX_PHOTOS = 4;

function Step({ n, title, children }) {
  return (
    <section className={card}>
      <h2 className="flex items-center gap-md font-title text-title-md text-on-surface mb-lg">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-muted text-primary font-label text-label">{n}</span>{title}
      </h2>
      {children}
    </section>
  );
}

/**
 * New return request (Stitch "New Return Request"): pick an item, reason (with the
 * matching return window), condition, photos, drop-off method and refund destination.
 */
export default function NewReturnRequestPage() {
  usePageTitle('New Return');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: items, loading } = useAsync(() => getReturnableItems(), []);
  const [key, setKey] = useState(null);
  const [reason, setReason] = useState('');
  const [condition, setCondition] = useState(ITEM_CONDITIONS[0]);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [dropOff, setDropOff] = useState('retail-point');
  const [rpId, setRpId] = useState(user?.preferredRetailPointId ?? 'RP-04');
  const [refundTo, setRefundTo] = useState('wallet');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const eligible = useMemo(() => (items ?? []).filter((i) => !i.alreadyRequested && (i.changeOfMindOk || i.faultyOk)), [items]);
  const selectedKey = key ?? eligible.find((i) => i.orderId === params.get('order'))?.key ?? eligible[0]?.key;
  const item = eligible.find((i) => i.key === selectedKey);
  const reasonDef = RETURN_REASONS.find((r) => r.value === reason);
  const needsPhotos = Boolean(reasonDef?.faulty);

  const addPhotos = (files) => {
    const imgs = [...files].filter((f) => /^image\//.test(f.type) && f.size <= 10 * 1024 * 1024);
    if (imgs.length < files.length) toast('Only images up to 10 MB can be added.', { tone: 'error' });
    setPhotos((p) => [...p, ...imgs.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))].slice(0, MAX_PHOTOS));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!reason) { setError('Choose a reason for the return.'); return; }
    setSubmitting(true);
    try {
      const ret = await createReturn({ item, reason, condition, notes, photos, dropOff: dropOff === 'retail-point' ? { method: 'retail-point', retailPointId: rpId } : { method: 'courier' }, refundTo });
      toast(`Return ${ret.id} requested. We'll let you know once it's authorised.`);
      navigate(`/account/returns/${ret.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AccountPage crumbs={[{ label: 'Returns', to: '/account/returns' }, { label: 'New return' }]} title="New return request" description="Choose the item, tell us what went wrong and how you'll send it back.">
      {loading ? (
        <Skeleton className="h-64" />
      ) : eligible.length === 0 ? (
        <EmptyState icon="assignment_return" title="Nothing to return right now" action={<Button to="/account/orders">View my orders</Button>}>Items can be returned once they have been delivered or collected.</EmptyState>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-lg">
          <Step n={1} title="Which item?">
            <fieldset className="space-y-sm">
              <legend className="sr-only">Item to return</legend>
              {eligible.map((i) => (
                <label key={i.key} className={cx('flex items-center gap-md rounded-md border p-md cursor-pointer transition-colors duration-state-change', i.key === selectedKey ? 'border-primary bg-muted/50' : 'border-border hover:border-primary')}>
                  <input type="radio" name="item" checked={i.key === selectedKey} onChange={() => { setKey(i.key); setReason(''); }} className="text-primary focus:ring-primary" />
                  <img src={i.image} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-body text-body-medium text-on-surface truncate">{i.name}</span>
                    <span className="block font-label text-label text-logo-slate">Order #{i.orderId} · Qty {i.qty} · Received {formatDate(i.receivedAt)}</span>
                    <span className={cx('block font-label text-label', i.changeOfMindOk ? 'text-primary' : 'text-tertiary')}>
                      {i.changeOfMindOk ? `Change-of-mind return until ${formatDate(i.changeOfMindEndsAt)}` : 'Faulty or damaged items only'}
                    </span>
                  </span>
                  <span className="font-body text-body-sm tabular-nums shrink-0">{formatRand(i.price * i.qty)}</span>
                </label>
              ))}
            </fieldset>
          </Step>

          <Step n={2} title="What's the problem?">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <Field as="select" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} required>
                <option value="">Choose a reason</option>
                {RETURN_REASONS.map((r) => (
                  <option key={r.value} value={r.value} disabled={!r.faulty && !item?.changeOfMindOk}>{r.label}{!r.faulty && !item?.changeOfMindOk ? ' (window closed)' : ''}</option>
                ))}
              </Field>
              <Field as="select" label="Item condition" value={condition} onChange={(e) => setCondition(e.target.value)}>
                {ITEM_CONDITIONS.map((c) => <option key={c}>{c}</option>)}
              </Field>
              <Field as="textarea" className="sm:col-span-2" label="Anything else we should know? (optional)" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="mt-lg">
              <p className="font-label text-label text-on-surface mb-xs">Photos {needsPhotos ? '(required for damaged or faulty items)' : '(optional)'}</p>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}
                className="flex flex-wrap gap-sm rounded-md border-2 border-dashed border-border p-md"
              >
                {photos.map((p, i) => (
                  <div key={p.url} className="relative w-20 h-20 rounded overflow-hidden bg-muted animate-scale-in">
                    <img src={p.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((ps) => ps.filter((x) => x !== p))} className="absolute top-[2px] right-[2px] w-6 h-6 rounded-full bg-surface/90 inline-flex items-center justify-center"><Icon name="close" className="text-body-sm" /></button>
                  </div>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <button type="button" onClick={() => fileRef.current?.click()} className="w-20 h-20 rounded border border-border inline-flex flex-col items-center justify-center gap-xs text-logo-slate hover:text-primary hover:border-primary">
                    <Icon name="add_a_photo" className="text-title-md" /><span className="font-label text-[11px]">Add</span>
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
              </div>
              <p className="font-label text-label text-logo-slate mt-xs">Up to {MAX_PHOTOS} images, 10 MB each. Drag and drop works too.</p>
            </div>
          </Step>

          <Step n={3} title="How will you send it back?">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md mb-lg">
              {[
                { value: 'retail-point', icon: 'storefront', title: 'Drop off at a Retail Point', text: 'Free · no printer needed, show your return code' },
                { value: 'courier', icon: 'local_shipping', title: 'Courier collection', text: 'We collect from your default address' },
              ].map((o) => (
                <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-lg cursor-pointer transition-colors duration-state-change', dropOff === o.value ? 'border-primary bg-muted/50' : 'border-border hover:border-primary')}>
                  <input type="radio" name="dropoff" checked={dropOff === o.value} onChange={() => setDropOff(o.value)} className="mt-1 text-primary focus:ring-primary" />
                  <span>
                    <span className="flex items-center gap-xs font-body text-body-medium text-on-surface"><Icon name={o.icon} className="text-title-md text-primary" />{o.title}</span>
                    <span className="block font-body text-body-sm text-logo-slate">{o.text}</span>
                  </span>
                </label>
              ))}
            </div>
            {dropOff === 'retail-point' && (
              <Field as="select" label="Retail Point" value={rpId} onChange={(e) => setRpId(e.target.value)} className="animate-fade-in">
                {retailPoints.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.area}</option>)}
              </Field>
            )}
          </Step>

          <Step n={4} title="Where should the refund go?">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {[
                { value: 'wallet', title: 'Martify Wallet', text: 'Credited as soon as the return passes inspection' },
                { value: 'original', title: 'Original payment method', text: 'Refunded via PayFast, usually 3–5 working days after inspection' },
              ].map((o) => (
                <label key={o.value} className={cx('flex items-start gap-md rounded-md border p-lg cursor-pointer transition-colors duration-state-change', refundTo === o.value ? 'border-primary bg-muted/50' : 'border-border hover:border-primary')}>
                  <input type="radio" name="refund" checked={refundTo === o.value} onChange={() => setRefundTo(o.value)} className="mt-1 text-primary focus:ring-primary" />
                  <span>
                    <span className="block font-body text-body-medium text-on-surface">{o.title}</span>
                    <span className="block font-body text-body-sm text-logo-slate">{o.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </Step>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-md">
            <p className="font-body text-body-sm text-logo-slate">Estimated refund <strong className="text-on-surface tabular-nums">{formatRand(item ? item.price * item.qty : 0)}</strong>, confirmed after inspection.</p>
            <div className="flex gap-sm">
              <Button variant="ghost" to="/account/returns">Cancel</Button>
              <Button type="submit" loading={submitting}>Submit return request</Button>
            </div>
          </div>
          {error && <p role="alert" className="flex items-center gap-sm rounded-md bg-[#FDECEC] px-lg py-md font-body text-body-sm text-error animate-fade-in"><Icon name="error" className="text-title-md" />{error}</p>}
        </form>
      )}
    </AccountPage>
  );
}
