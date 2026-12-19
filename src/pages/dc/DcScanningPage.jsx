import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import ChuteGrid from '../../components/ops/ChuteGrid';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { dcScan, getChutes, getDcParcels, swapCage } from '../../services/opsApi';
import { cx } from '../../utils/format';

/** DC scan station (Stitch "Parcel Scanning & Chute Sortation"): receive parcels in, then sort each to its chute. */
export default function DcScanningPage() {
  usePageTitle('Parcel Scanning');
  const [mode, setMode] = useState('receive');
  const [last, setLast] = useState(null);
  const { data, reload } = useAsync(() => Promise.all([getChutes(), getDcParcels()]), []);
  const [chutes, parcels] = data ?? [];
  const [run, busy] = useAction();
  const samples = (parcels ?? []).filter((p) => (mode === 'receive' ? p.status === 'Expected' : p.status === 'Received at DC')).map((p) => p.id).slice(0, 3);

  const onScan = async (code) => {
    setLast(null);
    const res = await dcScan(code, mode);
    setLast(res);
    reload();
    return res.message;
  };

  return (
    <PortalPage title="Scan & sort" description="Receive mode books parcels in from a load. Sort mode tells you which chute each parcel goes to.">
      <div className="flex gap-sm" role="radiogroup" aria-label="Scan mode">
        {[['receive', 'Receive'], ['sort', 'Sort']].map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => { setMode(v); setLast(null); }} className={cx('flex-1 sm:flex-none sm:w-40 h-12 rounded-md border-2 font-body text-body-medium', mode === v ? 'border-primary bg-primary text-on-primary' : 'border-border bg-surface')}>{l}</button>
        ))}
      </div>
      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        <ScanBox key={mode} label={mode === 'receive' ? 'Scan parcel to receive' : 'Scan parcel to sort'} onScan={onScan} samples={[...samples, ...(mode === 'receive' ? ['MTF-RTN-4117'] : [])]} />
        {last?.chute && (
          <div className="rounded-md bg-primary text-on-primary p-lg text-center animate-scale-in" aria-live="assertive">
            <p className="font-label text-label opacity-80">Put it in</p>
            <p className="font-display text-section-display tabular-nums">{last.chute.id}</p>
            <p className="font-body text-body-sm">{last.chute.destination}</p>
          </div>
        )}
      </section>
      {!data ? <Skeleton className="h-48" /> : (
        <section className="bg-surface border border-border rounded-md p-lg space-y-md">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <h2 className="font-title text-title-md">Chutes</h2>
            <div className="flex flex-wrap gap-xs">
              {chutes.filter((c) => c.filled / c.capacity >= 0.75).map((c) => <Button key={c.id} size="sm" variant="secondary" loading={busy === c.id} onClick={async () => { if (await run(c.id, () => swapCage(c.id), `${c.id}: full cage moved to the van bay.`)) reload(); }}>Swap cage {c.id}</Button>)}
            </div>
          </div>
          <ChuteGrid chutes={chutes} highlight={last?.chute?.id} />
        </section>
      )}
    </PortalPage>
  );
}
