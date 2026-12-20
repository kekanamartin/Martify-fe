import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import usePaged from '../../hooks/usePaged';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ServerTable from '../../components/portal/ServerTable';
import DetailList from '../../components/portal/DetailList';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Modal from '../../components/ui/Modal';
import Pill from '../../components/ops/Pill';
import Timeline from '../../components/ops/Timeline';
import Section from '../../components/ops/Section';
import { adminLogistics, downloadFile } from '../../services/logisticsApi';
import { label } from '../../components/ops/status';
import { formatDateTime } from '../../utils/format';

const STATUSES = ['CREATED', 'ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED', 'DELIVERED', 'FAILED', 'CANCELLED'];
const KINDS = ['HOME_DELIVERY', 'WAREHOUSE_TO_DC', 'DC_TO_RETAIL_POINT', 'VENDOR_PICKUP', 'CUSTOMER_RETURN', 'RETURN_TO_SENDER'];

/** One shipment: route, driver, proof of delivery, scan events, and the tools (assign, send, cancel, simulator). */
function ShipmentModal({ id, simulator, onClose, onChanged }) {
  const query = useAsync(() => (id ? adminLogistics.shipment(id) : Promise.resolve(null)), [id]);
  const drivers = useAsync(() => (id ? adminLogistics.drivers() : Promise.resolve({ items: [] })), [id]);
  const [driverId, setDriverId] = useState('');
  const [run, busy] = useAction();
  const after = () => { query.reload(); onChanged(); };
  return (
    <Modal open={Boolean(id)} onClose={onClose} title="Shipment" size="lg">
      {id && (
        <AsyncState query={query}>
          {(s) => s && (
            <div className="space-y-lg">
              <div className="flex flex-wrap items-center justify-between gap-md"><p className="font-title text-title-md">{s.trackingNumber}</p><Pill code={s.status} /></div>
              <DetailList items={[['Kind', label(s.kind)], ['Order', s.orderNumber], ['From', s.from], ['To', s.to], ['Attempt', s.attempt], ['Driver', s.driver ? `${s.driver.name}` : 'Not assigned'], ['Provider reference', s.providerOrderId ?? 'Not sent to the provider yet'], ['Parcel status', s.parcelStatusLabel], s.failureReason && ['Failure reason', s.failureReason]]} />
              {s.pod && (
                <Section title="Proof of delivery">
                  <p className="font-body text-body-sm">{[s.pod.name ? `Received by ${s.pod.name}` : 'Delivered', formatDateTime(s.pod.at), s.pod.note].filter(Boolean).join(' · ')}</p>
                  {s.pod.hasPhoto && <Button size="sm" variant="secondary" icon="image" loading={busy === 'pod'} onClick={() => run('pod', () => downloadFile(`/admin/logistics/shipments/${s.id}/pod-photo`, undefined, `proof-${s.trackingNumber}.jpg`))}>Download photo</Button>}
                </Section>
              )}
              {!['DELIVERED', 'ARRIVED', 'CANCELLED', 'FAILED'].includes(s.status) && (
                <Section title="Actions">
                  <div className="flex flex-wrap items-end gap-md">
                    <Field as="select" label="Driver" value={driverId} onChange={(e) => setDriverId(e.target.value)}>
                      <option value="">Choose a driver</option>
                      {(drivers.data?.items ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}{d.company ? ` (${d.company})` : ''}</option>)}
                    </Field>
                    <Button variant="secondary" disabled={!driverId} loading={busy === 'assign'} onClick={async () => { if (await run('assign', () => adminLogistics.assign(s.id, driverId), 'Driver assigned.')) after(); }}>Assign driver</Button>
                    <Button variant="secondary" icon="send" loading={busy === 'send'} onClick={async () => { if (await run('send', () => adminLogistics.send(s.id), 'Task sent to the delivery provider.')) after(); }}>{s.providerOrderId ? 'Send again' : 'Send to provider'}</Button>
                    <Button variant="danger" icon="cancel" loading={busy === 'cancel'} onClick={async () => { if (await run('cancel', () => adminLogistics.cancel(s.id), 'Task cancelled.')) after(); }}>Cancel task</Button>
                  </div>
                </Section>
              )}
              {simulator && !['DELIVERED', 'ARRIVED', 'CANCELLED', 'FAILED'].includes(s.status) && (
                <Section title="Test courier (development only)">
                  <p className="font-body text-body-sm text-logo-slate">These buttons pretend to be the courier. They are not shown with the live Shipday connection.</p>
                  <div className="flex flex-wrap gap-sm">
                    <Button variant="secondary" icon="skip_next" loading={busy === 'adv'} onClick={async () => { if (await run('adv', () => adminLogistics.simAdvance(s.id), 'Moved one step on.')) after(); }}>Move one step on</Button>
                    <Button variant="secondary" icon="report" loading={busy === 'fail'} onClick={async () => { if (await run('fail', () => adminLogistics.simFail(s.id, 'Nobody was home'), 'Delivery marked as failed.')) after(); }}>Fail the delivery</Button>
                  </div>
                </Section>
              )}
              <Section title="Scan events"><Timeline events={s.events.map((e) => ({ ...e, internal: e.internal || !e.visible }))} empty="No events yet." /></Section>
            </div>
          )}
        </AsyncState>
      )}
    </Modal>
  );
}

/** Admin › Shipments: every courier task across the network. */
export default function AdminShipmentsPage() {
  usePageTitle('Shipments');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const { query, setPage } = usePaged(adminLogistics.shipments, { ...(status && { status }), ...(kind && { kind }), ...(q && { q }) }, 25);
  const overview = useAsync(() => adminLogistics.overview(), []);
  const [open, setOpen] = useState(null);
  return (
    <PortalPage title="Shipments" description="Every courier task, from the warehouse to the customer or Retail Point.">
      <div className="flex flex-wrap items-end gap-md">
        <Field label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tracking number or provider reference" className="min-w-[240px]" />
        <Field as="select" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Field>
        <Field as="select" label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All</option>{KINDS.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Field>
      </div>
      <ServerTable query={query} onPage={setPage} onRowClick={(s) => setOpen(s.id)} empty="No shipments" emptyText="Shipments are created when a parcel is dispatched."
        columns={[
          { key: 'trackingNumber', header: 'Parcel', render: (s) => <span><span className="font-medium text-primary">{s.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{s.orderNumber}</span></span> },
          { key: 'kind', header: 'Kind', render: (s) => label(s.kind) },
          { key: 'route', header: 'Route', render: (s) => `${s.from ?? '–'} → ${s.to ?? '–'}` },
          { key: 'driver', header: 'Driver', render: (s) => s.driver?.name ?? 'Not assigned' },
          { key: 'at', header: 'Created', render: (s) => formatDateTime(s.createdAt) },
          { key: 'status', header: 'Status', render: (s) => <Pill code={s.status} /> },
        ]} />
      <ShipmentModal id={open} simulator={Boolean(overview.data?.shipday?.simulator)} onClose={() => setOpen(null)} onChanged={() => query.reload()} />
    </PortalPage>
  );
}
export { ShipmentModal };
