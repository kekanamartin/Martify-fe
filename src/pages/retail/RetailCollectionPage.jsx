import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import Section from '../../components/ops/Section';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import { rp, COLLECT_QR } from '../../services/logisticsApi';
import { daysText } from '../../components/ops/status';
import { cx, formatDateTime } from '../../utils/format';

/** What to tell the operator for each way a collection can fail. */
function explain(err) {
  if (err.status === 422) return { icon: 'lock_open', tone: 'warn', title: 'That code is not right', text: `${err.message} Ask the customer to check the latest message from Martify.` };
  if (err.status === 429) return { icon: 'lock', tone: 'bad', title: 'This parcel is locked', text: `${err.message} Do not hand it over. The customer can try again later.` };
  if (err.status === 410) return { icon: 'event_busy', tone: 'bad', title: 'The code has expired', text: `${err.message} Do not hand it over. The parcel goes back to the sender.` };
  if (err.status === 409) return { icon: 'block', tone: 'bad', title: 'Cannot be collected', text: err.message };
  if (err.status === 404) return { icon: 'search_off', tone: 'warn', title: 'Parcel not found at this Retail Point', text: 'Check the tracking number. The parcel may be at another Retail Point.' };
  return { icon: 'error', tone: 'bad', title: 'Something went wrong', text: err.message };
}

/**
 * Customer collection. A parcel can never be handed over without the one-time code: scan the customer's QR code
 * (it carries the parcel and the code), or enter the tracking number and the 6-digit code.
 */
export default function RetailCollectionPage() {
  usePageTitle('Customer Collection');
  const [tracking, setTracking] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [problem, setProblem] = useState(null);
  const [parcel, setParcel] = useState(null);

  const reset = () => { setTracking(''); setCode(''); setDone(null); setProblem(null); setParcel(null); };
  const collect = async (body) => {
    setBusy(true); setProblem(null);
    try {
      const r = await rp.collect(body);
      setDone(r);
    } catch (err) {
      setProblem(explain(err));
    } finally {
      setBusy(false);
    }
  };
  // Step 1: a scanner reads the customer's QR (collects at once) or the parcel label (shows the parcel and asks for the code).
  const onScan = async (text) => {
    setProblem(null);
    if (COLLECT_QR.test(text.trim())) { await collect({ code: text.trim() }); return null; }
    const t = text.trim().toUpperCase();
    const res = await rp.parcels({ view: 'ready', q: t, pageSize: 5 });
    const p = res.items.find((x) => x.trackingNumber === t) ?? (res.items.length === 1 ? res.items[0] : null);
    if (!p) throw new Error('No parcel with that tracking number is waiting for collection here.');
    setParcel(p); setTracking(p.trackingNumber);
    return `Found ${p.trackingNumber}. Ask the customer for their code.`;
  };
  const submit = (e) => {
    e.preventDefault();
    if (!/^\d{4,10}$/.test(code.trim())) { setProblem({ icon: 'pin', tone: 'warn', title: 'Enter the code', text: 'The code is 6 digits. It is in the message the customer got from Martify.' }); return; }
    collect({ trackingNumber: tracking, code: code.trim() });
  };

  if (done) {
    return (
      <PortalPage title="Customer collection">
        <div className="max-w-xl bg-[#E7F5EE] border border-success rounded-md p-xl space-y-md text-center">
          <Icon name="check_circle" className="text-success text-[64px]" />
          <h2 className="font-title text-title-md text-success">Handed over</h2>
          <p className="font-body text-body">Parcel {done.trackingNumber} was collected. The collection fee was recorded.</p>
          <Button size="lg" icon="how_to_reg" onClick={reset}>Next customer</Button>
        </div>
      </PortalPage>
    );
  }
  return (
    <PortalPage title="Customer collection" description="Check the customer's code before you hand the parcel over.">
      <div className="max-w-xl space-y-lg">
        <Section title="1. Scan the customer's QR code, or the parcel label">
          <ScanBox label="QR code or tracking number" placeholder="Scan or type" onScan={onScan} />
        </Section>
        {parcel && (
          <Section title="2. Enter the customer's code">
            <p className="font-body text-body-sm"><span className="font-medium">{parcel.trackingNumber}</span> · {parcel.customerName} · {parcel.orderNumber}<br /><span className="text-logo-slate">Ready since {formatDateTime(parcel.readyAt)} · {parcel.holdExpired ? 'holding time is over' : daysText(parcel.holdUntil)}</span></p>
            <form onSubmit={submit} className="space-y-md" noValidate>
              <Field label="Collection code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputClassName="h-14 text-center text-title-md tracking-[0.4em]" autoFocus />
              <div className="flex gap-sm"><Button type="submit" size="lg" loading={busy} icon="verified_user">Check code and hand over</Button><Button type="button" variant="ghost" size="lg" onClick={reset}>Start again</Button></div>
            </form>
          </Section>
        )}
        {problem && (
          <div role="alert" className={cx('rounded-md border p-lg flex gap-md', problem.tone === 'bad' ? 'bg-[#FDECEC] border-error' : 'bg-[#FFF6E5] border-[#E0A100]')}>
            <Icon name={problem.icon} className={cx('text-[32px] shrink-0', problem.tone === 'bad' ? 'text-error' : 'text-[#9A6B00]')} />
            <div><p className="font-title text-body-medium">{problem.title}</p><p className="font-body text-body-sm">{problem.text}</p></div>
          </div>
        )}
      </div>
    </PortalPage>
  );
}
