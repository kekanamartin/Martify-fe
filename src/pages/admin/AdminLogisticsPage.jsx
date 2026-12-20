import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatCard from '../../components/portal/StatCard';
import AsyncState from '../../components/ui/AsyncState';
import Section from '../../components/ops/Section';
import OpsList from '../../components/ops/OpsList';
import Pill from '../../components/ops/Pill';
import { adminLogistics } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';

/** Admin › Logistics dashboard: parcels by stage, work waiting per warehouse, things that need attention, aging parcels. */
export default function AdminLogisticsPage() {
  usePageTitle('Logistics Dashboard');
  const query = useAsync(() => adminLogistics.overview(), []);
  const whs = useAsync(() => adminLogistics.warehouses(), []);
  const open = useAsync(() => adminLogistics.discrepancies({ resolved: 'false' }), []);
  const aging = useAsync(() => adminLogistics.shipments({ status: 'ASSIGNED', pageSize: 100 }), []);
  return (
    <PortalPage title="Logistics dashboard" description="Where every parcel is, and what needs attention.">
      <AsyncState query={query}>
        {(o) => (
          <div className="space-y-xl">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
              <StatCard index={0} icon="shopping_basket" label="To pick" value={o.parcels.toPick} to="/admin/shipments" />
              <StatCard index={1} icon="inventory_2" label="Being picked" value={o.parcels.picking} />
              <StatCard index={2} icon="package_2" label="Packed, not sent" value={o.parcels.packed} />
              <StatCard index={3} icon="local_shipping" label="In transit" value={o.parcels.inTransit} to="/admin/shipments" />
              <StatCard index={4} icon="hub" label="At distribution centres" value={o.parcels.atDc} />
              <StatCard index={5} icon="storefront" label="Waiting at Retail Points" value={o.parcels.atRetailPoint} />
              <StatCard index={6} icon="report" label="Delivery failed" value={o.parcels.deliveryFailed} />
              <StatCard index={7} icon="route" label="Open courier tasks" value={o.shipments.open} to="/admin/shipments" hint={o.shipments.taskNotCreated ? `${o.shipments.taskNotCreated} not sent to the provider` : undefined} />
            </div>
            <Section title="Needs attention">
              <div className="grid sm:grid-cols-3 gap-md">
                <StatCard icon="rule" label="Open differences" value={o.attention.openDiscrepancies} />
                <StatCard icon="assignment_return" label="Returns to decide" value={o.attention.returnsWaitingForDecision} to="/admin/returns" />
                <StatCard icon="webhook" label="Courier events ignored (7 days)" value={o.attention.webhookEventsIgnored7d} to="/admin/shipday" />
              </div>
            </Section>
            <Section title="Parcels waiting in each warehouse">
              <AsyncState query={whs}>
                {({ items }) => {
                  const rows = items.map((w) => ({ ...w, parcels: o.warehouseQueues.find((q) => q.warehouseId === w.id)?.parcels ?? 0 }));
                  return (
                    <OpsList query={{ ...whs, data: { items: rows } }} empty="No warehouses" emptyIcon="warehouse"
                      columns={[{ key: 'name', header: 'Warehouse', render: (w) => <span className="font-medium">{w.name}</span> }, { key: 'parcels', header: 'To pick, picking or packed', align: 'right' }, { key: 'active', header: 'Status', render: (w) => (w.active ? 'Active' : 'Switched off') }]} />
                  );
                }}
              </AsyncState>
            </Section>
            <Section title="Open differences (missing, extra, damaged)">
              <OpsList query={open} empty="Nothing to resolve" emptyText="Differences found when a manifest is checked appear here." emptyIcon="task_alt"
                columns={[{ key: 'trackingNumber', header: 'Parcel', render: (d) => d.trackingNumber ?? '–' }, { key: 'kind', header: 'Kind', render: (d) => <Pill code={d.kind} /> }, { key: 'atType', header: 'Found at', render: (d) => (d.atType === 'DC' ? 'Distribution centre' : 'Retail Point') }, { key: 'note', header: 'Note', render: (d) => d.note ?? '–' }, { key: 'createdAt', header: 'When', render: (d) => formatDateTime(d.createdAt) }]} />
            </Section>
            <Section title="Courier tasks waiting for a courier">
              <OpsList query={aging} pick={(d) => d.items.filter((s) => Date.now() - new Date(s.createdAt).getTime() > 24 * 3600_000)} empty="No courier task has waited more than a day" emptyIcon="schedule"
                columns={[{ key: 'trackingNumber', header: 'Parcel' }, { key: 'to', header: 'To' }, { key: 'driver', header: 'Driver', render: (s) => s.driver?.name ?? 'Not assigned' }, { key: 'createdAt', header: 'Created', render: (s) => formatDateTime(s.createdAt) }]} />
            </Section>
          </div>
        )}
      </AsyncState>
    </PortalPage>
  );
}
