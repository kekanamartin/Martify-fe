import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from './PortalPage';
import DataTable from './DataTable';
import StatCard from './StatCard';
import StatusBadge from './StatusBadge';
import Button from '../ui/Button';
import Drawer from '../ui/Drawer';
import Field from '../ui/Field';
import Skeleton from '../ui/Skeleton';
import { adjustWallet, getLedger, getWallets, setWalletStatus, settleWallets } from '../../services/adminApi';
import { cx, formatDateTime, formatRand } from '../../utils/format';

/**
 * Admin view of one wallet type (customer, vendor, Retail Point or delivery partner):
 * balances split into available / pending / reserved, a per-wallet ledger, manual
 * adjustments with a reason, freeze, and batch settlement where it applies.
 */
export default function WalletsView({ type, title, description, holderLabel, extraColumns = [], settleLabel }) {
  const { data, loading, reload } = useAsync(() => getWallets(type), [type]);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [adj, setAdj] = useState({ amount: '', reason: '' });
  const w = data?.find((x) => x.id === openId);
  const ledger = useAsync(() => (w ? getLedger(type, w.id) : Promise.resolve([])), [w?.id, w?.available]);
  const sum = (k) => (data ?? []).reduce((s, x) => s + x[k], 0);

  const columns = [
    { key: 'holder', header: holderLabel, render: (x) => <div><p className="text-on-surface">{x.holder}</p><p className="font-label text-label text-logo-slate tabular-nums">{x.id}</p></div> },
    ...extraColumns,
    { key: 'available', header: 'Available', align: 'right', render: (x) => formatRand(x.available) },
    { key: 'pending', header: 'Pending', align: 'right', render: (x) => <span className="text-logo-slate">{formatRand(x.pending)}</span> },
    { key: 'reserved', header: 'Reserved', align: 'right', render: (x) => <span className="text-logo-slate">{x.reserved ? formatRand(x.reserved) : '—'}</span> },
    { key: 'status', header: 'Status', render: (x) => <StatusBadge status={x.status} size="sm" /> },
  ];

  const adjust = async (e) => {
    e.preventDefault();
    if (await run('adj', () => adjustWallet(type, w.id, Number(adj.amount), adj.reason), 'Adjustment posted to the ledger.')) { setAdj({ amount: '', reason: '' }); reload(); }
  };

  return (
    <PortalPage title={title} description={description} actions={settleLabel && <Button icon="payments" loading={busy === 'settle'} onClick={async () => { if (await run('settle', () => settleWallets(type), (r) => `${r.count} payouts created, ${formatRand(r.total)} in total.`)) reload(); }}>{settleLabel}</Button>}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />) : (
          <>
            <StatCard index={0} icon="account_balance_wallet" label="Available" value={formatRand(sum('available'))} hint={`${data.length} wallets`} />
            <StatCard index={1} icon="hourglass_top" label="Pending" value={formatRand(sum('pending'))} hint="Not yet cleared" />
            <StatCard index={2} icon="lock" label="Reserved" value={formatRand(sum('reserved'))} hint="Held for open orders or disputes" />
          </>
        )}
      </div>
      <DataTable columns={columns} rows={data ?? []} loading={loading} onRowClick={(x) => setOpenId(x.id)} searchText={(x) => `${x.holder} ${x.id}`} searchPlaceholder={`${holderLabel} or wallet ID`}
        filters={[{ value: 'all', label: 'All' }, { value: 'frozen', label: 'Frozen', test: (x) => x.status === 'Frozen' }]} />

      <Drawer padded open={Boolean(w)} onClose={() => setOpenId(null)} title={w ? `${w.holder} · ${w.id}` : ''} width="max-w-xl">
        {w && (
          <div className="space-y-lg">
            <dl className="grid grid-cols-3 gap-md rounded-md bg-muted p-md">
              {[['Available', w.available], ['Pending', w.pending], ['Reserved', w.reserved]].map(([l, v]) => <div key={l}><dt className="font-label text-label text-logo-slate">{l}</dt><dd className="font-title text-body-medium tabular-nums">{formatRand(v)}</dd></div>)}
            </dl>
            <div className="flex items-center justify-between gap-md">
              <StatusBadge status={w.status} />
              <Button size="sm" variant={w.status === 'Frozen' ? 'secondary' : 'danger'} loading={busy === 'freeze'} onClick={async () => { if (await run('freeze', () => setWalletStatus(type, w.id, w.status === 'Frozen' ? 'Active' : 'Frozen'), w.status === 'Frozen' ? 'Wallet unfrozen.' : 'Wallet frozen. No money can move in or out.')) reload(); }}>{w.status === 'Frozen' ? 'Unfreeze' : 'Freeze wallet'}</Button>
            </div>
            <form onSubmit={adjust} noValidate className="rounded-md border border-border p-md space-y-md">
              <h3 className="font-title text-body-medium">Manual adjustment</h3>
              <div className="grid grid-cols-1 sm:grid-cols-[8rem_1fr] gap-md">
                <Field label="Amount (R)" inputMode="decimal" placeholder="150 or -150" value={adj.amount} onChange={(e) => setAdj({ ...adj, amount: e.target.value })} />
                <Field label="Reason (kept in the ledger)" value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} />
              </div>
              <Button type="submit" size="sm" loading={busy === 'adj'} disabled={!adj.amount}>Post adjustment</Button>
            </form>
            <section>
              <h3 className="font-title text-body-medium mb-sm">Ledger</h3>
              {ledger.loading ? <Skeleton className="h-40" /> : (
                <ul className="divide-y divide-border font-body text-body-sm">
                  {ledger.data.map((l) => (
                    <li key={l.ref} className="grid grid-cols-[1fr_auto] gap-x-md py-sm">
                      <span className="text-on-surface">{l.kind}{l.note ? ` · ${l.note}` : ''}</span>
                      <span className={cx('tabular-nums text-right', l.amount > 0 && 'text-success')}>{l.amount > 0 ? '+' : '−'}{formatRand(Math.abs(l.amount))}</span>
                      <span className="font-label text-label text-logo-slate tabular-nums">{l.ref} · {formatDateTime(l.at)} · {l.by}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </Drawer>
    </PortalPage>
  );
}

WalletsView.propTypes = {
  type: PropTypes.oneOf(['customer', 'vendor', 'retail-point', 'delivery-partner']).isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  holderLabel: PropTypes.string.isRequired,
  extraColumns: PropTypes.array,
  settleLabel: PropTypes.string,
};
