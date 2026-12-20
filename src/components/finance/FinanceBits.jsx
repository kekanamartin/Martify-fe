import { useState } from 'react';
import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import Button from '../ui/Button';
import { reportsApi } from '../../services/financeApi';
import StatCard from '../portal/StatCard';
import StatusBadge from '../portal/StatusBadge';
import AsyncState from '../ui/AsyncState';
import EmptyState from '../ui/EmptyState';
import Field from '../ui/Field';
import Tabs from '../ui/Tabs';
import Skeleton from '../ui/Skeleton';
import Pagination from '../ui/Pagination';
import { cx, formatDateTime, formatRand } from '../../utils/format';

/** Available, pending and reserved money of one wallet. */
export function Balances({ data, pendingHint = 'Earned, not yet released', reservedHint = 'Set aside for an order or payout', availableHint }) {
  if (!data) return <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
      <StatCard index={0} icon="account_balance_wallet" label="Available" value={formatRand(data.available)} hint={availableHint} />
      <StatCard index={1} icon="hourglass_top" label="Pending" value={formatRand(data.pending ?? 0)} hint={pendingHint} />
      <StatCard index={2} icon="lock_clock" label="Reserved" value={formatRand(data.reserved ?? 0)} hint={reservedHint} />
    </div>
  );
}
Balances.propTypes = { data: PropTypes.object, pendingHint: PropTypes.string, reservedHint: PropTypes.string, availableHint: PropTypes.string };

const BUCKETS = [{ value: 'AVAILABLE', label: 'Available' }, { value: 'PENDING', label: 'Pending' }, { value: 'RESERVED', label: 'Reserved' }];

/** A wallet statement: date filter, running balance, opening and closing balance. `load(params)` returns the statement JSON. */
export function Statement({ load, buckets = true, deps = [], exportPath, exportParams }) {
  const [bucket, setBucket] = useState('AVAILABLE');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [run, busy] = useAction();
  const query = useAsync(() => load({ bucket, page, pageSize: 25, ...(from && { from }), ...(to && { to }) }), [bucket, from, to, page, ...deps]);
  return (
    <div className="space-y-lg">
      {buckets && <Tabs tabs={BUCKETS} value={bucket} onChange={(v) => { setBucket(v); setPage(1); }} />}
      <div className="flex flex-wrap items-end gap-md">
        <Field label="From" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <Field label="To" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        {exportPath && <div className="flex gap-sm"><Button variant="secondary" size="sm" icon="download" loading={busy === 'csv'} onClick={() => run('csv', () => reportsApi.statement(exportPath, 'csv', { bucket, ...exportParams, ...(from && { from }), ...(to && { to }) }), 'CSV downloaded.')}>CSV</Button><Button variant="secondary" size="sm" icon="table_view" loading={busy === 'xlsx'} onClick={() => run('xlsx', () => reportsApi.statement(exportPath, 'xlsx', { bucket, ...exportParams, ...(from && { from }), ...(to && { to }) }), 'Excel file downloaded.')}>Excel</Button></div>}
      </div>
      <AsyncState query={query}>
        {(s) => (s.total === 0 ? (
          <EmptyState icon="receipt_long" title="No entries yet">Money coming in and going out of this balance will show here.</EmptyState>
        ) : (
          <div className="space-y-md">
            <div className="flex flex-wrap justify-between gap-md font-label text-label text-logo-slate">
              <span>Opening balance <b className="text-on-surface tabular-nums">{formatRand(s.openingBalance)}</b></span>
              <span>Closing balance <b className="text-on-surface tabular-nums">{formatRand(s.closingBalance)}</b></span>
            </div>
            <div className="bg-surface border border-border rounded-md overflow-x-auto">
              <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 640 }}>
                <thead className="bg-muted/50 font-label text-label text-logo-slate">
                  <tr><th className="px-lg py-md font-normal">Date</th><th className="px-lg py-md font-normal">What happened</th><th className="px-lg py-md font-normal text-right">In</th><th className="px-lg py-md font-normal text-right">Out</th><th className="px-lg py-md font-normal text-right">Balance</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {s.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-lg py-md whitespace-nowrap text-logo-slate">{r.atText}</td>
                      <td className="px-lg py-md min-w-[220px]">{r.description}</td>
                      <td className={cx('px-lg py-md text-right tabular-nums', r.in > 0 && 'text-success')}>{r.in > 0 ? formatRand(r.in) : '—'}</td>
                      <td className="px-lg py-md text-right tabular-nums">{r.out > 0 ? formatRand(r.out) : '—'}</td>
                      <td className="px-lg py-md text-right tabular-nums font-medium">{formatRand(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={s.page} pages={Math.max(1, Math.ceil(s.total / s.pageSize))} onChange={setPage} />
          </div>
        ))}
      </AsyncState>
    </div>
  );
}
Statement.propTypes = { load: PropTypes.func.isRequired, buckets: PropTypes.bool, deps: PropTypes.array, exportPath: PropTypes.string, exportParams: PropTypes.object };

import { REFUND_STATUS } from './labels';

/** The refunds list used by the customer, the vendor and Finance. */
export function RefundsTable({ items, showVendor = false, showShare = false, actions }) {
  if (!items.length) return <EmptyState icon="currency_exchange" title="No refunds yet">Refunds for returns and cancelled orders will show here.</EmptyState>;
  return (
    <div className="bg-surface border border-border rounded-md overflow-x-auto">
      <table className="w-full text-left font-body text-body-sm" style={{ minWidth: 760 }}>
        <thead className="bg-muted/50 font-label text-label text-logo-slate">
          <tr>
            <th className="px-lg py-md font-normal">Date</th><th className="px-lg py-md font-normal">Order</th>
            {showVendor && <th className="px-lg py-md font-normal">Vendor</th>}
            <th className="px-lg py-md font-normal text-right">Refund</th><th className="px-lg py-md font-normal">Went to</th>
            {showShare && <th className="px-lg py-md font-normal text-right">Vendor share</th>}
            <th className="px-lg py-md font-normal">Status</th><th className="px-lg py-md font-normal">Reason</th>
            {actions && <th className="px-lg py-md font-normal"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((r) => (
            <tr key={r.id}>
              <td className="px-lg py-md whitespace-nowrap text-logo-slate">{formatDateTime(r.completedAt ?? r.createdAt)}</td>
              <td className="px-lg py-md">{r.orderNumber}{r.parcel ? <span className="block font-label text-label text-logo-slate">{r.parcel}</span> : null}</td>
              {showVendor && <td className="px-lg py-md">{r.vendor ?? '—'}</td>}
              <td className="px-lg py-md text-right tabular-nums font-medium">{formatRand(r.amount)}<span className="block font-label text-label text-logo-slate font-normal">goods {formatRand(r.goods)}{r.delivery > 0 ? ` + delivery ${formatRand(r.delivery)}` : ''}</span></td>
              <td className="px-lg py-md">{r.toWallet > 0 && r.toOriginal > 0 ? `${formatRand(r.toOriginal)} original, ${formatRand(r.toWallet)} wallet` : r.toWallet > 0 ? 'Martify wallet' : r.destination === 'UNALLOCATED' ? 'Original payment' : 'Original payment'}</td>
              {showShare && <td className="px-lg py-md text-right tabular-nums">{formatRand(r.vendorShare ?? 0)}</td>}
              <td className="px-lg py-md"><StatusBadge status={REFUND_STATUS[r.status] ?? r.status} size="sm" />{r.failureReason && <span className="block font-label text-label text-error">{r.failureReason}</span>}</td>
              <td className="px-lg py-md max-w-[260px] break-words">{r.reason}{r.returnReference ? <span className="block font-label text-label text-logo-slate">Return {r.returnReference}</span> : null}</td>
              {actions && <td className="px-lg py-md">{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
RefundsTable.propTypes = { items: PropTypes.array.isRequired, showVendor: PropTypes.bool, showShare: PropTypes.bool, actions: PropTypes.func };
