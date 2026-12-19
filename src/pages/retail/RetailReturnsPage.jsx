import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import { acceptReturn, lookupReturn } from '../../services/opsApi';
import { RETURN_CONDITIONS } from '../../data/mockOps';
import { formatDateTime } from '../../utils/format';

/**
 * Returns acceptance (Stitch "Returns Acceptance"): only returns the customer requested online
 * and Martify authorised are accepted. The customer gets a receipt; refunds follow DC inspection.
 */
export default function RetailReturnsPage() {
  usePageTitle('Returns Acceptance');
  const [ret, setRet] = useState(null);
  const [form, setForm] = useState({ condition: '', note: '' });
  const [receipt, setReceipt] = useState(null);
  const [run, busy] = useAction();
  const reset = () => { setRet(null); setReceipt(null); setForm({ condition: '', note: '' }); };

  return (
    <PortalPage title="Accept a return" description="Ask for the return code from the customer's email or account." width="max-w-5xl">
      {!ret && <section className="bg-surface border border-border rounded-md p-lg sm:p-xl"><ScanBox label="Return code" placeholder="R4122" onScan={async (c) => { setRet(await lookupReturn(c)); return null; }} samples={['R4122', 'R4125']} /></section>}
      {ret && !receipt && (
        <form noValidate className="bg-surface border-2 border-primary rounded-md p-lg sm:p-xl space-y-lg" onSubmit={async (e) => { e.preventDefault(); const r = await run('acc', () => acceptReturn(ret.code, form)); if (r) setReceipt(r); }}>
          <div><p className="font-label text-label text-logo-slate">{ret.returnId} · order {ret.orderId}</p><h2 className="font-title text-title-md">{ret.name}</h2><p className="font-body text-body-sm text-logo-slate">{ret.customer} · {ret.reason}</p></div>
          <fieldset><legend className="font-label text-label text-logo-slate mb-xs">Condition of the item</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              {RETURN_CONDITIONS.map((c) => <label key={c} className="flex items-center gap-sm rounded-md border border-border p-md min-h-[48px] cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-muted"><input type="radio" name="cond" className="accent-primary w-5 h-5" checked={form.condition === c} onChange={() => setForm({ ...form, condition: c })} /><span className="font-body text-body-sm">{c}</span></label>)}
            </div>
          </fieldset>
          <Field as="textarea" rows={2} label="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <div className="flex flex-wrap justify-end gap-sm"><Button variant="ghost" onClick={reset}>Cancel</Button><Button type="submit" size="lg" icon="receipt_long" loading={busy === 'acc'}>Accept & print receipt</Button></div>
        </form>
      )}
      {receipt && (
        <section className="bg-surface border border-border rounded-md p-xl space-y-md animate-scale-in" aria-live="polite">
          <div className="flex items-center gap-sm text-success"><Icon name="task_alt" className="text-[32px]" /><p className="font-title text-title-md">Return accepted</p></div>
          <dl className="grid grid-cols-2 gap-sm font-body text-body-sm">
            <dt className="text-logo-slate">Receipt</dt><dd className="tabular-nums">{receipt.receipt}</dd>
            <dt className="text-logo-slate">Return parcel</dt><dd className="tabular-nums">{receipt.parcel}</dd>
            <dt className="text-logo-slate">Accepted</dt><dd className="tabular-nums">{formatDateTime(receipt.acceptedAt)}</dd>
            <dt className="text-logo-slate">Condition</dt><dd>{receipt.condition}</dd>
          </dl>
          <p className="font-body text-body-sm text-logo-slate">Label the bag with the return parcel number and put it with outgoing parcels. The refund is decided after the DC inspects the item.</p>
          <div className="flex flex-wrap gap-sm"><Button variant="secondary" icon="print" onClick={() => window.print()}>Print receipt</Button><Button onClick={reset}>Next return</Button></div>
        </section>
      )}
    </PortalPage>
  );
}
