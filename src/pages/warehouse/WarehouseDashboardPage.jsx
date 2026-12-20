import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import OpsList from '../../components/ops/OpsList';
import Section from '../../components/ops/Section';
import { wh } from '../../services/logisticsApi';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';

const LOW = 5;

/** Warehouse dashboard: what is waiting to be picked, packed, dispatched and received, and what is low on stock. */
export default function WarehouseDashboardPage() {
  usePageTitle('Warehouse dashboard');
  const { user } = useAuth();
  const me = useAsync(() => wh.me(), []);
  const packed = useAsync(() => wh.parcels({ view: 'packed', pageSize: 1 }), []);
  const stock = useAsync(() => wh.stock({ pageSize: 100 }), []);
  const low = { ...stock, data: stock.data && { items: stock.data.items.filter((s) => s.available <= LOW).slice(0, 10) } };
  const fulfil = can(user, ['warehouse.fulfil']);

  return (
    <PortalPage title="Dashboard" description="What needs doing in your warehouse right now.">
      <AsyncState query={me} rows={2}>
        {(d) => (
          <>
            <p className="font-body text-body-sm text-logo-slate">{d.warehouses.map((w) => `${w.name} (${w.code})`).join(' · ') || 'No warehouse is assigned to you yet. Ask an administrator.'}</p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-md">
              {fulfil && <StatCard index={0} icon="shopping_basket" label="Parcels to pick" value={d.queues.toPick} to="/warehouse/picking" />}
              {fulfil && <StatCard index={1} icon="deployed_code" label="Being picked or packed" value={d.queues.picking} to="/warehouse/packing" />}
              {fulfil && <StatCard index={2} icon="local_shipping" label="Packed, to dispatch" value={packed.data ? packed.data.total : '…'} to="/warehouse/dispatch" />}
              {can(user, ['warehouse.inbound', 'warehouse.manage']) && <StatCard index={3} icon="move_to_inbox" label="Inbound shipments waiting" value={d.queues.inboundOpen} to="/warehouse/incoming" />}
              {can(user, ['warehouse.manage', 'warehouse.inbound']) && <StatCard index={4} icon="swap_horiz" label="Transfers waiting" value={d.queues.transfersOpen} to="/warehouse/transfers" />}
              {can(user, ['warehouse.inbound']) && <StatCard index={5} icon="assignment_return" label="Returns on the way" value={d.queues.returnsExpected} to="/warehouse/returns" />}
            </div>
          </>
        )}
      </AsyncState>
      <Section title={`Low stock (${LOW} or fewer available)`}>
        <OpsList query={low} empty="Nothing is running low" emptyIcon="check_circle" rowKey={(r) => `${r.warehouseId}-${r.item.productId}-${r.item.variantId}`}
          columns={[
            { key: 'name', header: 'Product', render: (r) => <span>{r.item.name}{r.item.option ? ` · ${r.item.option}` : ''}</span> },
            { key: 'warehouse', header: 'Warehouse' },
            { key: 'available', header: 'Available', align: 'right' },
            { key: 'reserved', header: 'Reserved', align: 'right' },
          ]} />
      </Section>
    </PortalPage>
  );
}
