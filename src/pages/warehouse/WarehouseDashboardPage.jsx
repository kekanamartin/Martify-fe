import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AlertList from '../../components/ops/AlertList';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { getEvents, getWarehouseDashboard } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

const FLOW = [
  ['/warehouse/incoming', 'local_shipping', 'Incoming'], ['/warehouse/receiving', 'qr_code_scanner', 'Receive'], ['/warehouse/allocation', 'account_tree', 'Allocate'],
  ['/warehouse/picking', 'shopping_basket', 'Pick'], ['/warehouse/packing', 'package_2', 'Pack'], ['/warehouse/dispatch', 'local_shipping', 'Dispatch'],
];

/** Warehouse overview (Stitch "Warehouse Dashboard Overview") for the Gauteng pilot warehouse. */
export default function WarehouseDashboardPage() {
  usePageTitle('Warehouse Dashboard');
  const { data } = useAsync(() => Promise.all([getWarehouseDashboard(), getEvents('WH-GP-01')]), []);
  const [dash, events] = data ?? [];
  const s = dash?.stats;

  return (
    <PortalPage title={dash ? `${dash.warehouse.name} (${dash.warehouse.id})` : 'Warehouse'} description={dash && `${dash.warehouse.city} · manager ${dash.warehouse.manager}`}
      actions={<><Button variant="secondary" icon="qr_code_scanner" to="/warehouse/receiving">Receive stock</Button><Button icon="shopping_basket" to="/warehouse/picking">Pick orders</Button></>}>
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            <StatCard index={0} icon="local_shipping" label="Deliveries due today" value={s.arriving} to="/warehouse/incoming" />
            <StatCard index={1} icon="account_tree" label="Orders to allocate" value={s.awaiting} to="/warehouse/allocation" />
            <StatCard index={2} icon="shopping_basket" label="Being picked" value={s.picking} hint={`${s.packing} waiting to pack`} to="/warehouse/picking" />
            <StatCard index={3} icon="package_2" label="Packed, not dispatched" value={s.packed} to="/warehouse/dispatch" />
            <StatCard index={4} icon="inventory_2" label="Units on hand" value={s.units.toLocaleString('en-ZA')} to="/warehouse/inventory" />
            <StatCard index={5} icon="gpp_maybe" label="In quarantine" value={s.quarantine} to="/warehouse/returns" />
            <StatCard index={6} icon="swap_horiz" label="Transfers moving" value={s.transfers} to="/warehouse/transfers" />
            <StatCard index={7} icon="qr_code_2" label="Scanner" value="Ready" hint="Look up any bin or barcode" to="/warehouse/scanning" />
          </div>

          <nav aria-label="Order flow" className="bg-surface border border-border rounded-md p-md overflow-x-auto">
            <ol className="flex items-center gap-xs min-w-max">
              {FLOW.map(([to, icon, label], i) => (
                <li key={to} className="flex items-center gap-xs">
                  <Link to={to} className="flex items-center gap-xs rounded-md px-md py-sm hover:bg-muted font-body text-body-sm"><Icon name={icon} className="text-primary" />{label}</Link>
                  {i < FLOW.length - 1 && <Icon name="arrow_forward" className="text-logo-slate" />}
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl items-start">
            <AlertList alerts={dash.alerts} />
            <section className="bg-surface border border-border rounded-md">
              <h2 className="font-title text-title-md px-lg py-md border-b border-border">Recent activity</h2>
              {events.length === 0 ? <p className="px-lg py-lg font-body text-body-sm text-logo-slate">Scans and stock movements from this session show here.</p> : (
                <ul className="divide-y divide-border">
                  {events.map((e) => <li key={e.id} className="px-lg py-sm font-body text-body-sm"><span className="text-on-surface">{e.type}</span> · {e.ref} <span className="text-logo-slate">· {e.detail} · {e.by} · {formatDateTime(e.at)}</span></li>)}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </PortalPage>
  );
}
