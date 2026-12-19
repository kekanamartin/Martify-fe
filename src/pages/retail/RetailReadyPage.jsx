import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { getRpParcels, resendCollectionNotice, returnExpiredToDc } from '../../services/opsApi';
import { HOLD_DAYS, REMINDER_DAYS } from '../../data/mockOps';
import { formatDate } from '../../utils/format';

/**
 * Parcels ready for collection (Stitch "Parcels Ready for Collection"). Held 7 days with
 * reminders on days 1, 4 and 6; after that the parcel goes back to the DC.
 */
export default function RetailReadyPage() {
  usePageTitle('Ready for Collection');
  const { data, reload } = useAsync(() => getRpParcels(), []);
  const [run, busy] = useAction();
  const rows = (data ?? []).filter((p) => p.status === 'Ready for collection');
  const columns = [
    { key: 'shelf', header: 'Shelf', render: (p) => <span className="font-title text-title-md tabular-nums">{p.shelf}</span> },
    { key: 'customer', header: 'Customer', render: (p) => <div><p className="text-on-surface">{p.customer}</p><p className="font-label text-label text-logo-slate tabular-nums">{p.phone}</p></div> },
    { key: 'orderId', header: 'Order', render: (p) => <div><p className="tabular-nums">{p.orderId}</p><p className="font-label text-label text-logo-slate tabular-nums">{p.id} · {p.items} item{p.items > 1 ? 's' : ''}</p></div> },
    { key: 'holdDay', header: 'Hold', render: (p) => {
      const over = p.holdDay > HOLD_DAYS;
      return <div><Badge size="sm" tone={over ? 'danger' : p.holdDay >= 6 ? 'outline' : 'muted'}>{over ? 'Hold ended' : `Day ${p.holdDay} of ${HOLD_DAYS}`}</Badge><p className="font-label text-label text-logo-slate mt-xs">{over ? 'Ended' : 'Ends'} {formatDate(p.expiresAt)}</p></div>;
    } },
    { key: 'reminders', header: 'Reminders', sort: false, render: (p) => <span className="font-label text-label text-logo-slate">{REMINDER_DAYS.map((d) => `${p.remindersSent?.includes(d) ? '✓' : '·'} day ${d}`).join('  ')}</span> },
    { key: 'act', header: '', sort: false, render: (p) => (p.holdDay > HOLD_DAYS
      ? <Button size="sm" variant="danger" loading={busy === p.id} onClick={async () => { if (await run(p.id, () => returnExpiredToDc(p.id), 'Moved to outgoing. Hand it to the next DC driver.')) reload(); }}>Send back to DC</Button>
      : <Button size="sm" variant="ghost" loading={busy === p.id} onClick={() => run(p.id, () => resendCollectionNotice(p.id), (r) => `Collection notice re-sent to ${r.to}.`)}>Resend notice</Button>) },
  ];
  return (
    <PortalPage title="Ready for collection" description="Customers collect with their PIN or QR code. Reminders go out automatically on days 1, 4 and 6.">
      <DataTable columns={columns} rows={rows} loading={!data} minWidth={860} searchText={(p) => `${p.customer} ${p.orderId} ${p.id} ${p.shelf}`} searchPlaceholder="Customer, order, parcel or shelf"
        filters={[{ value: 'all', label: 'All' }, { value: 'soon', label: 'Ending soon', test: (p) => p.holdDay >= 6 && p.holdDay <= HOLD_DAYS }, { value: 'over', label: 'Hold ended', test: (p) => p.holdDay > HOLD_DAYS }]} />
    </PortalPage>
  );
}
