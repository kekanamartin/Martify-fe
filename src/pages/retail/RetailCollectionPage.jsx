import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Icon from '../../components/ui/Icon';
import { completeCollection, devCollectionCodes, lookupCollection, verifyCollection } from '../../services/opsApi';
import { cx } from '../../utils/format';

const STEPS = ['Find', 'Check code', 'Hand over'];

/**
 * Customer collection (Stitch "Customer Collection"). A parcel can never be marked collected
 * without a successful PIN or QR check (planning doc 2.6): the API refuses it.
 */
export default function RetailCollectionPage() {
  usePageTitle('Customer Collection');
  const [parcel, setParcel] = useState(null);
  const [method, setMethod] = useState('OTP');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [check, setCheck] = useState(null);
  const [idChecked, setIdChecked] = useState(false);
  const [done, setDone] = useState(null);
  const [run, busy] = useAction();
  const step = done ? 3 : check ? 2 : parcel ? 1 : 0;
  const testCode = import.meta.env.DEV && parcel && devCollectionCodes(parcel.id);

  const reset = () => { setParcel(null); setPin(''); setPinError(''); setCheck(null); setIdChecked(false); setDone(null); setMethod('OTP'); };

  const find = async (code) => {
    const p = await lookupCollection(code);
    setParcel(p);
    if (p.viaQr) { setMethod('QR'); setCheck(await verifyCollection(p.id, { method: 'QR', code })); }
    return null;
  };
  const verifyPin = async (e) => {
    e.preventDefault();
    try {
      setCheck(await verifyCollection(parcel.id, { method: 'OTP', code: pin }));
      setPinError('');
    } catch (err) { setPinError(err.message); }
  };
  const scanQr = async (code) => { setCheck(await verifyCollection(parcel.id, { method: 'QR', code })); return null; };
  const handOver = async () => {
    const res = await run('hand', () => completeCollection(parcel.id, check.token, { idChecked }));
    if (res) setDone(res);
  };

  return (
    <PortalPage title="Customer collection" description="Find the parcel, check the customer's PIN or QR code, then hand it over." width="max-w-5xl">
      <ol className="grid grid-cols-3 gap-sm" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={cx('flex items-center gap-xs rounded-md px-sm py-sm font-label text-label', i < step ? 'bg-[#E7F5EE] text-success' : i === step ? 'bg-primary text-on-primary' : 'bg-muted text-logo-slate')}>
            <Icon name={i < step ? 'check_circle' : 'radio_button_unchecked'} className="shrink-0 hidden sm:inline" /><span className="truncate">{i + 1}. {s}</span>
          </li>
        ))}
      </ol>

      {!parcel && (
        <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
          <ScanBox label="Scan the customer's QR code, or type the order or parcel number" onScan={find} samples={['MTF-89451', 'MTFQR-89410', 'MTF-89302']} />
        </section>
      )}

      {parcel && !done && (
        <section className="bg-surface border-2 border-primary rounded-md p-lg sm:p-xl space-y-lg">
          <div className="flex flex-wrap items-start justify-between gap-md">
            <div>
              <p className="font-label text-label text-logo-slate">Order {parcel.orderId} · {parcel.items} item{parcel.items > 1 ? 's' : ''}</p>
              <h2 className="font-title text-title-md text-on-surface">{parcel.customer}</h2>
              <p className="font-body text-body-sm text-logo-slate">Day {parcel.holdDay} of 7</p>
            </div>
            <div className="text-right"><p className="font-label text-label text-logo-slate">Shelf</p><p className="font-display text-section-display text-primary tabular-nums">{parcel.shelf}</p></div>
          </div>

          {!check ? (
            <div className="space-y-md">
              <div className="flex gap-sm" role="radiogroup" aria-label="Check method">
                {[['OTP', 'Collection PIN'], ['QR', 'QR code']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={method === v} onClick={() => setMethod(v)} className={cx('flex-1 h-12 rounded-md border-2 font-body text-body-medium', method === v ? 'border-primary text-primary bg-muted' : 'border-border')}>{l}</button>)}
              </div>
              {method === 'OTP' ? (
                <form onSubmit={verifyPin} className="space-y-sm">
                  <label className="block">
                    <span className="block font-label text-label text-logo-slate mb-xs">Ask the customer for the 4-digit PIN from their SMS or email</span>
                    <input value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinError(''); }} inputMode="numeric" autoComplete="one-time-code" autoFocus aria-invalid={Boolean(pinError)}
                      className="w-full sm:w-64 h-16 rounded-md border-2 border-secondary text-center font-display text-section-display tracking-[0.5em] tabular-nums focus:border-primary outline-none" />
                  </label>
                  {pinError && <p role="alert" className="font-body text-body-sm text-error">{pinError}</p>}
                  <Button type="submit" size="lg" disabled={pin.length !== 4}>Check PIN</Button>
                </form>
              ) : <ScanBox label="Scan the QR code on the customer's phone" onScan={scanQr} samples={testCode ? [testCode.qr] : []} />}
              {testCode && method === 'OTP' && <p className="font-label text-label text-logo-slate">Test PIN (dev only): {testCode.pin}</p>}
            </div>
          ) : (
            <div className="space-y-md animate-fade-in">
              <p className="flex items-center gap-sm rounded-md bg-[#E7F5EE] text-success px-md py-sm font-body text-body-medium"><Icon name="verified" />{check.method === 'QR' ? 'QR code' : 'PIN'} verified</p>
              <Checkbox checked={idChecked} onChange={(e) => setIdChecked(e.target.checked)} label={`The person collecting is ${parcel.customer} or someone they sent with the code`} />
              <Button size="lg" block icon="handshake" disabled={!idChecked} loading={busy === 'hand'} onClick={handOver}>Hand over parcel</Button>
            </div>
          )}
          <Button variant="ghost" onClick={reset}>Cancel</Button>
        </section>
      )}

      {done && (
        <section className="bg-surface border border-border rounded-md p-xl text-center space-y-md animate-scale-in" aria-live="polite">
          <Icon name="task_alt" className="text-success text-[48px]" />
          <p className="font-title text-title-md">Collected</p>
          <p className="font-body text-body-sm text-logo-slate">{done.orderId} handed to {done.customer}. The customer gets a confirmation and R10 is added to your earnings.</p>
          <Button size="lg" onClick={reset}>Next customer</Button>
        </section>
      )}
    </PortalPage>
  );
}
