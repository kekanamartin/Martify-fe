import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import { SETTLEMENT_STATUS } from '../../components/finance/labels';
import { adminFin } from '../../services/financeApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatRand } from '../../utils/format';

const minus = (n) => (n > 0 ? `−${formatRand(n)}` : n < 0 ? `+${formatRand(-n)}` : formatRand(0));
const RUN_STATUS = { DRAFT: 'Waiting for review', APPROVED: 'Approved', PAID: 'Paid', CANCELLED: 'Cancelled' };

/** Payout runs: Finance creates a run (a weekly job also does), reviews each vendor, approves it and marks each payment as paid with the bank reference. */
export default function AdminPayoutsPage() {
  usePageTitle('Payouts');
  const { user } = useAuth();
  const manage = can(user, ['finance.manage']);
  const runs = useAsync(() => adminFin.runs(), []);
  const [openId, setOpenId] = useState(null);
  const [run, busy] = useAction();
  const create = async () => {
    const r = await run('create', () => adminFin.createRun(), (x) => `Payout run ${x.reference} created with ${x.settlements} vendors.`);
    if (r) { runs.reload(); setOpenId(r.id); }
  };
  return (
    <PortalPage title="Payouts" description="Weekly payout runs. Only money released 7 days after delivery is included, from R100, and only to vendors with a verified bank account." actions={manage && <Button icon="add" loading={busy === 'create'} onClick={create}>Create payout run</Button>}>
      {openId ? <RunDetail id={openId} manage={manage} onBack={() => { setOpenId(null); runs.reload(); }} /> : (
        <AsyncState query={runs}>
          {(r) => (r.items.length === 0 ? <EmptyState icon="payments" title="No payout runs yet">Create the first run when vendors have released money.</EmptyState> : (
            <div className="bg-surface border border-border rounded-md overflow-x-auto">
              <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 560 }}>
                <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th className="px-lg py-md font-normal">Run</th><th className="px-lg py-md font-normal">Created</th><th className="px-lg py-md font-normal text-right">Vendors</th><th className="px-lg py-md font-normal text-right">To pay</th><th className="px-lg py-md font-normal">Status</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {r.items.map((x) => (
                    <tr key={x.id} className="cursor-pointer hover:bg-muted/40" onClick={() => setOpenId(x.id)}>
                      <td className="px-lg py-md font-medium text-primary">{x.reference}</td><td className="px-lg py-md text-logo-slate">{x.createdAtText}</td>
                      <td className="px-lg py-md text-right">{x.settlements}</td><td className="px-lg py-md text-right tabular-nums">{formatRand(x.payable)}</td><td className="px-lg py-md"><StatusBadge status={RUN_STATUS[x.status]} size="sm" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </AsyncState>
      )}
    </PortalPage>
  );
}

function RunDetail({ id, manage, onBack }) {
  const query = useAsync(() => adminFin.run(id), [id]);
  const [run, busy] = useAction();
  const [pay, setPay] = useState(null);
  const [ref, setRef] = useState('');
  const [refError, setRefError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const act = async (key, fn, msg) => { if (await run(key, fn, msg)) query.reload(); };
  const payable = (query.data?.settlements ?? []).filter((s) => s.status === 'CREATED');
  const hasOther = (query.data?.settlements ?? []).some((s) => s.other !== 0);
  return (
    <AsyncState query={query}>
      {(d) => (
        <div className="space-y-lg">
          <div className="flex flex-wrap items-center gap-md">
            <Button variant="secondary" size="sm" icon="arrow_back" onClick={onBack}>All runs</Button>
            <h2 className="font-title text-title-md">{d.reference}</h2><StatusBadge status={RUN_STATUS[d.status]} size="sm" />
            {manage && d.status === 'DRAFT' && <><Button loading={busy === 'ok'} onClick={() => setConfirm(true)}>Approve run</Button><Button variant="secondary" loading={busy === 'no'} onClick={() => act('no', () => adminFin.cancelRun(id), 'Run cancelled.')}>Cancel run</Button></>}
          </div>
          <div className="bg-surface border border-border rounded-md overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 760 }}>
              <thead className="bg-muted/50 font-label text-label text-logo-slate"><tr><th className="px-lg py-md font-normal">Vendor</th><th className="px-lg py-md font-normal text-right">Gross sales</th><th className="px-lg py-md font-normal text-right">Commission</th><th className="px-lg py-md font-normal text-right">Refunds and recoveries</th>{hasOther && <th className="px-lg py-md font-normal text-right">Delivery and other</th>}<th className="px-lg py-md font-normal text-right">Net payout</th><th className="px-lg py-md font-normal">Status</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {d.settlements.map((s) => (
                  <tr key={s.id}>
                    <td className="px-lg py-md">{s.vendor}<span className="block font-label text-label text-logo-slate">{s.reference}{s.vatRegistered ? ' · VAT registered' : ''}</span></td>
                    <td className="px-lg py-md text-right tabular-nums">{formatRand(s.sales)}</td><td className="px-lg py-md text-right tabular-nums">{minus(s.commission)}</td><td className="px-lg py-md text-right tabular-nums">{minus(s.refunds)}</td>{hasOther && <td className="px-lg py-md text-right tabular-nums">{formatRand(s.other)}</td>}<td className="px-lg py-md text-right tabular-nums font-medium">{formatRand(s.net)}</td>
                    <td className="px-lg py-md"><StatusBadge status={SETTLEMENT_STATUS[s.status]} size="sm" />{s.note && <span className="block font-label text-label text-logo-slate max-w-[260px]">{s.note}</span>}{s.paidReference && <span className="block font-label text-label text-logo-slate">Ref {s.paidReference}</span>}</td>
                    <td className="px-lg py-md text-right">{manage && s.status === 'APPROVED' && <Button size="sm" onClick={() => { setPay(s); setRef(''); setRefError(''); }}>Mark paid</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Modal open={confirm} onClose={() => setConfirm(false)} title="Approve this payout run?" footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button loading={busy === 'ok'} onClick={async () => { await act('ok', () => adminFin.approveRun(id), 'Run approved. The money is set aside. Now pay each vendor by bank transfer.'); setConfirm(false); }}>Approve run</Button></>}>
            <p className="font-body text-body-sm">You are about to approve <b>{formatRand(payable.reduce((n, s) => n + s.net, 0))}</b> for <b>{payable.length}</b> {payable.length === 1 ? 'vendor' : 'vendors'}. The money is set aside for the bank transfers. Vendors that are on hold or below the minimum are not included.</p>
          </Modal>
          <Modal open={Boolean(pay)} onClose={() => setPay(null)} title="Mark as paid" footer={<><Button variant="secondary" onClick={() => setPay(null)}>Cancel</Button><Button loading={busy === 'paid'} onClick={async () => {
            if (ref.trim().length < 3) { setRefError('Enter the bank payment reference (at least 3 characters).'); return; }
            setRefError('');
            const ok = await run('paid', () => adminFin.markPaid(pay.id, ref.trim()), 'Marked as paid. The vendor was told.');
            if (ok) { setPay(null); query.reload(); }
          }}>Mark as paid</Button></>}>
            {pay && (
              <div className="space-y-md">
                <p className="font-body text-body-sm">Pay <b>{formatRand(pay.net)}</b> to {pay.vendor} by bank transfer first. Then enter the bank payment reference. There is no bank connection, so this is recorded by hand.</p>
                <Field label="Bank payment reference" value={ref} onChange={(e) => { setRef(e.target.value); setRefError(''); }} error={refError} required />
              </div>
            )}
          </Modal>
        </div>
      )}
    </AsyncState>
  );
}
