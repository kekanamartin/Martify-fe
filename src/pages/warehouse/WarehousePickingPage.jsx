import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import ParcelQueue from '../../components/ops/ParcelQueue';
import PickList from '../../components/ops/PickList';
import ScanBox from '../../components/ops/ScanBox';
import Section from '../../components/ops/Section';
import { wh } from '../../services/logisticsApi';

/** One parcel being picked: start, scan or mark every line, then go to packing. */
function PickScreen({ id }) {
  const nav = useNavigate();
  const query = useAsync(() => wh.parcel(id), [id]);
  const [run, busy] = useAction();
  const reload = query.reload;
  return (
    <AsyncState query={query}>
      {(d) => {
        const p = d.parcel;
        const picking = p.status === 'PICKING';
        return (
          <>
            <Section>
              <p className="font-title text-title-md">{p.trackingNumber}</p>
              <p className="font-body text-body-sm text-logo-slate">Order {p.orderNumber} · {p.units} unit(s) · going to {p.destination.type === 'RETAIL_POINT' ? p.destination.name : p.destination.city ?? 'a home address'}</p>
              {p.status === 'PAYMENT_CONFIRMED' && <Button size="lg" icon="play_arrow" loading={busy === 'start'} onClick={async () => { if (await run('start', () => wh.startPick(id), 'Picking started.')) reload(); }}>Start picking</Button>}
              {!['PAYMENT_CONFIRMED', 'PICKING'].includes(p.status) && <p className="font-body text-body-sm text-logo-slate">This parcel is “{p.statusLabel}”, so it cannot be picked.</p>}
            </Section>
            {picking && (
              <>
                <Section title="Scan each item">
                  <ScanBox label="Scan the item barcode" onScan={async (code) => { await wh.pickScan(id, { code, quantity: 1 }); reload(); return 'Counted.'; }} />
                </Section>
                <Section title="Pick list">
                  <PickList lines={d.lines} busy={busy} onPick={async (l) => { if (await run(l.id, () => wh.pickScan(id, { code: l.sku, quantity: 1 }))) reload(); }} />
                  {d.complete ? (
                    <Button size="lg" icon="package_2" onClick={() => nav(`/warehouse/packing?id=${id}`)}>Everything picked: go to packing</Button>
                  ) : <p className="font-label text-label text-logo-slate">Pick every line before you pack.</p>}
                </Section>
              </>
            )}
          </>
        );
      }}
    </AsyncState>
  );
}

/** Parcels waiting to be picked, and the picking screen. */
export default function WarehousePickingPage() {
  usePageTitle('Picking');
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('to_pick');
  const id = params.get('id');
  return (
    <PortalPage title="Picking" description="Paid orders that must be taken off the shelves." crumbs={id ? [{ label: 'Picking', to: '/warehouse/picking' }, { label: 'Pick list' }] : undefined}>
      {id ? <PickScreen id={id} /> : (
        <>
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'to_pick', label: 'To pick' }, { value: 'picking', label: 'Being picked' }]} />
          <ParcelQueue key={tab} view={tab} onOpen={(p) => nav(`/warehouse/picking?id=${p.id}`)} empty={tab === 'to_pick' ? 'Nothing to pick' : 'Nothing is being picked'} emptyText="New paid orders appear here." />
        </>
      )}
    </PortalPage>
  );
}
