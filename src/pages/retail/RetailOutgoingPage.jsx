import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import Field from '../../components/ui/Field';
import Skeleton from '../../components/ui/Skeleton';
import { getRpOutgoing, handOverOutgoing } from '../../services/opsApi';
import { drivers } from '../../data/mockOps';
import { formatDateTime } from '../../utils/format';

/** Outgoing parcels (Stitch "Outgoing Parcels"): accepted returns and expired holds going back to the DC. */
export default function RetailOutgoingPage() {
  usePageTitle('Outgoing Parcels');
  const { data, reload } = useAsync(() => getRpOutgoing(), []);
  const [run, busy] = useAction();
  const [picked, setPicked] = useState([]);
  const [driver, setDriver] = useState('');
  const waiting = (data ?? []).filter((o) => o.status === 'Waiting for DC driver');
  const done = (data ?? []).filter((o) => o.status !== 'Waiting for DC driver');

  return (
    <PortalPage title="Outgoing parcels" description="Tick each parcel as you hand it to the DC driver.">
      {!data ? <Skeleton className="h-64" /> : (
        <>
          <section className="bg-surface border border-border rounded-md">
            <h2 className="font-title text-title-md px-lg py-md border-b border-border">Waiting for the DC driver ({waiting.length})</h2>
            <ul className="divide-y divide-border">
              {waiting.map((o) => (
                <li key={o.id} className="px-lg py-md">
                  <Checkbox checked={picked.includes(o.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, o.id] : picked.filter((x) => x !== o.id))}
                    label={<span><span className="tabular-nums text-on-surface">{o.id}</span> · {o.type} <span className="block font-body text-body-sm text-logo-slate">{o.description} · since {formatDateTime(o.since)}</span></span>} />
                </li>
              ))}
              {!waiting.length && <li className="px-lg py-md font-body text-body-sm text-logo-slate">Nothing to send.</li>}
            </ul>
            {waiting.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-end gap-md px-lg py-md border-t border-border">
                <Field as="select" label="DC driver collecting" value={driver} onChange={(e) => setDriver(e.target.value)} className="sm:w-72">
                  <option value="">Choose</option>{drivers.map((d) => <option key={d.id}>{d.name}</option>)}
                </Field>
                <Button size="lg" disabled={!picked.length || !driver} loading={busy === 'hand'} onClick={async () => { if (await run('hand', () => handOverOutgoing(picked, driver), (r) => `${r.count} parcel${r.count > 1 ? 's' : ''} handed to ${driver}.`)) { setPicked([]); reload(); } }}>Hand over ({picked.length})</Button>
              </div>
            )}
          </section>
          {done.length > 0 && (
            <section className="bg-surface border border-border rounded-md">
              <h2 className="font-title text-title-md px-lg py-md border-b border-border">Handed over</h2>
              <ul className="divide-y divide-border">{done.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-sm px-lg py-sm font-body text-body-sm"><span className="tabular-nums">{o.id} · {o.handedTo}</span><StatusBadge status={o.status} size="sm" /></li>)}</ul>
            </section>
          )}
        </>
      )}
    </PortalPage>
  );
}
