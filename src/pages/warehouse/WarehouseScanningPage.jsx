import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import PortalPage from '../../components/portal/PortalPage';
import ScanBox from '../../components/ops/ScanBox';
import Badge from '../../components/ui/Badge';
import { getBins, getFulfilmentOrders } from '../../services/opsApi';
import { formatDateTime } from '../../utils/format';

/** Scanner lookup (Stitch "Barcode & LPN Scanner Terminal"): scan any shelf, product, tote or parcel to see what it is. */
export default function WarehouseScanningPage() {
  usePageTitle('Barcode Scanning');
  const [history, setHistory] = useState([]);

  const lookup = async (raw) => {
    const code = raw.toUpperCase();
    const [bins, orders] = await Promise.all([getBins(), getFulfilmentOrders()]);
    let hit = null;
    const bin = bins.find((b) => b.bin === code);
    const product = bins.filter((b) => b.barcode === code || b.sku === code);
    const tote = orders.filter((o) => o.tote === code);
    const parcel = orders.find((o) => o.parcelId === code || o.id === code);
    if (bin) hit = { kind: 'Shelf', title: bin.bin, lines: [`${bin.name} (${bin.sku})`, `${bin.onHand} on hand · ${bin.reserved} reserved · ${bin.available} available`] };
    else if (product.length) hit = { kind: 'Product', title: product[0].name, lines: product.map((b) => `${b.bin}: ${b.available} available of ${b.onHand}`) };
    else if (tote.length) hit = { kind: 'Tote', title: code, lines: tote.map((o) => `${o.id} · ${o.qty} × ${o.name} · ${o.status}`) };
    else if (parcel) hit = { kind: parcel.parcelId ? 'Parcel' : 'Order', title: parcel.parcelId ?? parcel.id, lines: [`${parcel.qty} × ${parcel.name}`, `${parcel.status} · ${parcel.channel}: ${parcel.destination}`] };
    if (!hit) throw new Error(`${code} is not a shelf, product, tote or parcel in this warehouse.`);
    setHistory((h) => [{ ...hit, code, at: new Date().toISOString() }, ...h].slice(0, 12));
    return `${hit.kind}: ${hit.title}`;
  };

  return (
    <PortalPage title="Scanner" description="Look up anything with a barcode. Nothing changes here; use receiving, picking or adjustments to move stock.">
      <section className="bg-surface border border-border rounded-md p-lg sm:p-xl">
        <ScanBox label="Scan a shelf, product, tote or parcel" onScan={lookup} samples={['A-01-02', '6009801234608', 'T-14', 'MTF-TRK-700301']} />
      </section>
      <section className="bg-surface border border-border rounded-md">
        <h2 className="font-title text-title-md px-lg py-md border-b border-border">Scan history</h2>
        <ul className="divide-y divide-border">
          {history.map((h, i) => (
            <li key={`${h.code}-${i}`} className="px-lg py-md space-y-xs animate-fade-in">
              <div className="flex flex-wrap items-center gap-sm"><Badge tone="info" size="sm">{h.kind}</Badge><span className="font-body text-body-medium tabular-nums">{h.title}</span><span className="font-label text-label text-logo-slate ml-auto">{formatDateTime(h.at)}</span></div>
              {h.lines.map((l) => <p key={l} className="font-body text-body-sm text-logo-slate">{l}</p>)}
            </li>
          ))}
          {!history.length && <li className="px-lg py-lg font-body text-body-sm text-logo-slate">Scans from this session appear here.</li>}
        </ul>
      </section>
    </PortalPage>
  );
}
