import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import ParcelQueue from '../../components/ops/ParcelQueue';
import PickList from '../../components/ops/PickList';
import Section from '../../components/ops/Section';
import { wh } from '../../services/logisticsApi';

/** Weigh and pack one picked parcel. A Retail Point parcel over the limit is blocked with a clear message. */
function PackScreen({ id }) {
  const nav = useNavigate();
  const query = useAsync(() => Promise.all([wh.parcel(id), wh.me()]), [id]);
  const [weight, setWeight] = useState('');
  const [count, setCount] = useState('1');
  const [run, busy] = useAction();
  return (
    <AsyncState query={query}>
      {([d, me]) => {
        const p = d.parcel;
        const max = me.settings.retailPointMaxKg;
        const rp = p.deliveryMethod === 'RETAIL_POINT';
        const kg = Number(weight);
        const over = rp && kg > max;
        return (
          <>
            <Section>
              <p className="font-title text-title-md">{p.trackingNumber}</p>
              <p className="font-body text-body-sm text-logo-slate">Order {p.orderNumber} · {p.units} unit(s) · estimated weight {p.weightKg ?? '–'} kg</p>
              {rp && <p className="rounded-md bg-muted px-md py-sm font-body text-body-sm text-primary">This parcel goes to a Retail Point. The packed weight must be <b>{max} kg or less</b>.</p>}
            </Section>
            {p.status === 'PACKED' ? (
              <Section><p className="font-body text-body text-success">Packed at {p.packedWeightKg} kg.</p><Button icon="local_shipping" onClick={() => nav('/warehouse/dispatch')}>Go to dispatch</Button></Section>
            ) : p.status !== 'PICKING' ? (
              <Section><p className="font-body text-body-sm text-logo-slate">This parcel is “{p.statusLabel}”, so it cannot be packed.</p></Section>
            ) : (
              <>
                <Section title="Picked items"><PickList lines={d.lines} />{!d.complete && <p className="font-body text-body-sm text-error">Not everything is picked yet. <Button variant="link" to={`/warehouse/picking?id=${id}`}>Go back to picking</Button></p>}</Section>
                <Section title="Weigh and pack">
                  <div className="grid grid-cols-2 gap-md">
                    <Field label="Packed weight (kg)" type="number" step="0.01" min="0" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} error={over ? `Over the ${max} kg Retail Point limit.` : undefined} />
                    <Field label="Number of packages" type="number" min="1" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
                  </div>
                  {over && <p className="rounded-md bg-[#FDECEC] px-md py-sm font-body text-body-sm text-error">This parcel is too heavy for a Retail Point. Do not seal it. Ask an administrator to change how it is delivered.</p>}
                  <Button size="lg" icon="package_2" disabled={!d.complete || !(kg > 0) || over} loading={busy === 'pack'}
                    onClick={async () => { if (await run('pack', () => wh.pack(id, { weightKg: kg, packageCount: Number(count) || 1 }), 'Parcel packed.')) nav('/warehouse/dispatch'); }}>Confirm packed</Button>
                </Section>
              </>
            )}
          </>
        );
      }}
    </AsyncState>
  );
}

/** Parcels that are fully picked and waiting to be packed. */
export default function WarehousePackingPage() {
  usePageTitle('Packing');
  const nav = useNavigate();
  const [params] = useSearchParams();
  const id = params.get('id');
  return (
    <PortalPage title="Packing" description="Weigh and pack parcels that have been picked." crumbs={id ? [{ label: 'Packing', to: '/warehouse/packing' }, { label: 'Pack' }] : undefined}>
      {id ? <PackScreen id={id} /> : <ParcelQueue view="picking" onOpen={(p) => nav(`/warehouse/packing?id=${p.id}`)} empty="Nothing to pack" emptyText="Parcels appear here once picking has started." />}
    </PortalPage>
  );
}
