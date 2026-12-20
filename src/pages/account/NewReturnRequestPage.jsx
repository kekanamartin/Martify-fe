import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import { customerLogistics } from '../../services/logisticsApi';
import { shopApi } from '../../services/shopApi';
import { label } from '../../components/ops/status';
import { formatDate } from '../../utils/format';

const REASONS = ['CHANGE_OF_MIND', 'FAULTY', 'WRONG_ITEM', 'DAMAGED_ON_ARRIVAL', 'OTHER'];

function ReturnForm({ eligibility: e }) {
  const navigate = useNavigate();
  const [run, busy] = useAction();
  const rps = useAsync(() => shopApi.retailPoints(), []);
  const [reason, setReason] = useState(e.changeOfMindOpen ? 'CHANGE_OF_MIND' : 'FAULTY');
  const [method, setMethod] = useState('PICKUP');
  const [rpId, setRpId] = useState('');
  const [details, setDetails] = useState('');
  const [qty, setQty] = useState({});
  const [errors, setErrors] = useState({});

  const com = reason === 'CHANGE_OF_MIND';
  const allowed = e.items.filter((i) => i.returnable > 0 && (!com || i.changeOfMindAllowed));
  // Each item starts at 1 unit (or the most that can still be returned, if that is less). Set it to 0 to leave an item out.
  const unitsOf = (i) => qty[i.orderItemId] ?? String(Math.min(1, i.returnable));
  const submit = async (ev) => {
    ev.preventDefault();
    const err = {};
    const items = allowed.map((i) => ({ orderItemId: i.orderItemId, quantity: Number(unitsOf(i) || 0) })).filter((i) => i.quantity > 0);
    if (!items.length) err.items = 'Choose at least one item and how many.';
    if (allowed.some((i) => Number(unitsOf(i) || 0) > i.returnable)) err.items = 'You cannot return more units than you bought.';
    if (!com && details.trim().length < 5) err.details = 'Please tell us what is wrong.';
    if (method === 'RETAIL_POINT_DROP_OFF' && !rpId) err.rp = 'Choose the Retail Point where you will drop it off.';
    setErrors(err);
    if (Object.keys(err).length) return;
    const body = { subOrderNumber: e.subOrderNumber, reason, method, items, ...(details.trim() ? { details: details.trim() } : {}), ...(method === 'RETAIL_POINT_DROP_OFF' ? { retailPointId: rpId } : {}) };
    const r = await run('go', () => customerLogistics.createReturn(body), (x) => `Return ${x.reference} sent. We will tell you when it is approved.`);
    if (r) navigate(`/account/returns/${r.reference}`);
  };

  return (
    <form onSubmit={submit} className="space-y-lg max-w-2xl" noValidate>
      <div className="rounded-md bg-muted p-lg font-body text-body-sm space-y-xs">
        <p>Delivered {formatDate(e.delivered)}.</p>
        <p>Change of mind: until {formatDate(e.changeOfMindUntil)} {e.changeOfMindOpen ? '' : <strong>(closed)</strong>}</p>
        <p>Faulty or wrong item: until {formatDate(e.faultyUntil)} {e.faultyOpen ? '' : <strong>(closed)</strong>}</p>
      </div>
      <Field as="select" label="Why are you returning it?" value={reason} onChange={(ev) => { setReason(ev.target.value); setQty({}); }}>
        {REASONS.map((r) => <option key={r} value={r} disabled={r === 'CHANGE_OF_MIND' ? !e.changeOfMindOpen : !e.faultyOpen}>{label(r)}{(r === 'CHANGE_OF_MIND' ? !e.changeOfMindOpen : !e.faultyOpen) ? ' (not available: time is over)' : ''}</option>)}
      </Field>
      <fieldset className="space-y-sm">
        <legend className="font-navigation text-navigation text-on-surface mb-xs">What are you sending back?</legend>
        {allowed.length === 0 && <p className="font-body text-body-sm text-logo-slate">{com ? 'None of the items in this parcel can be returned for change of mind.' : 'Every item in this parcel is already in a return.'}</p>}
        {allowed.map((i) => (
          <div key={i.orderItemId} className="flex items-center justify-between gap-md border border-border rounded-md p-md">
            <span className="font-body text-body-sm">{i.name}<span className="block font-label text-label text-logo-slate">You can return up to {i.returnable}</span></span>
            <Field label="Units" aria-label={`Units of ${i.name}`} type="number" min="0" max={i.returnable} inputMode="numeric" value={unitsOf(i)} onChange={(ev) => setQty((q) => ({ ...q, [i.orderItemId]: ev.target.value }))} className="w-24" />
          </div>
        ))}
        {errors.items && <p role="alert" className="font-label text-label text-error">{errors.items}</p>}
      </fieldset>
      <Field as="textarea" label={com ? 'Anything we should know? (optional)' : 'What is wrong?'} value={details} onChange={(ev) => setDetails(ev.target.value)} error={errors.details} maxLength={1000} inputClassName="min-h-[100px]" />
      <Field as="select" label="How will you send it back?" value={method} onChange={(ev) => setMethod(ev.target.value)}>
        <option value="PICKUP">A courier collects it from my address</option>
        <option value="RETAIL_POINT_DROP_OFF">I drop it off at a Retail Point</option>
      </Field>
      {method === 'RETAIL_POINT_DROP_OFF' && (
        <AsyncState query={rps}>
          {(res) => (
            <Field as="select" label="Retail Point" value={rpId} onChange={(ev) => setRpId(ev.target.value)} error={errors.rp}>
              <option value="">Choose a Retail Point</option>
              {(res.items ?? res).map((r) => <option key={r.id} value={r.id}>{r.name} · {r.city}</option>)}
            </Field>
          )}
        </AsyncState>
      )}
      <p className="font-body text-body-sm text-logo-slate">Your refund is processed after we receive and check the item. Nothing is refunded when you send this request.</p>
      <Button type="submit" size="lg" loading={busy === 'go'}>Send return request</Button>
    </form>
  );
}

/** Account › Return an item (from the parcel on an order). */
export default function NewReturnRequestPage() {
  usePageTitle('Return an Item');
  const [params] = useSearchParams();
  const parcel = params.get('parcel');
  const query = useAsync(() => (parcel ? customerLogistics.eligibility(parcel) : Promise.resolve(null)), [parcel]);
  return (
    <AccountPage title="Return an item" crumbs={[{ label: 'My returns', to: '/account/returns' }, { label: 'New return' }]}>
      {!parcel ? (
        <EmptyState icon="assignment_return" title="Choose the parcel to return" action={<Button to="/account/orders">Go to my orders</Button>}>Open the order and choose “Return an item” on the parcel you want to send back.</EmptyState>
      ) : (
        <AsyncState query={query}>
          {(e) => {
            if (!e.delivered) return <EmptyState icon="schedule" title="This parcel has not been delivered yet">You can return an item after you receive it. Until then, you can cancel the parcel from the order page if it has not been sent.</EmptyState>;
            if (e.openReturn) return <EmptyState icon="assignment_return" title="This parcel already has a return in progress" action={<Button to={`/account/returns/${e.openReturn}`}>See return {e.openReturn}</Button>}>Finish that return first.</EmptyState>;
            if (!e.changeOfMindOpen && !e.faultyOpen) return <EmptyState icon="event_busy" title="The return time is over for this parcel">Change-of-mind returns closed on {formatDate(e.changeOfMindUntil)} and faulty-item returns closed on {formatDate(e.faultyUntil)}. If you think this is wrong, please <Link className="text-primary underline" to="/account/support/new">contact support</Link>.</EmptyState>;
            return <ReturnForm eligibility={e} />;
          }}
        </AsyncState>
      )}
    </AccountPage>
  );
}
