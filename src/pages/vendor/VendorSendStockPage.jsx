import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import { createInboundShipment, estimateHandling, getInboundShipments, getVendorProducts } from '../../services/vendorApi';
import { WAREHOUSES } from '../../data/mockVendorPortal';
import { productById } from '../../data/mockProducts';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRand } from '../../utils/format';

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };

/**
 * Send stock to Martify (Stitch "Send Stock to Martify"): book an inbound shipment
 * (ASN). The warehouse scans each unit on arrival and records shortages and damage.
 */
export default function VendorSendStockPage() {
  usePageTitle('Send Stock to Martify');
  const { toast } = useToast();
  const products = useAsync(() => getVendorProducts(), []);
  const shipments = useAsync(() => getInboundShipments(), []);
  const [warehouseId, setWarehouseId] = useState(WAREHOUSES[0].id);
  const [expectedAt, setExpectedAt] = useState(tomorrow());
  const [lines, setLines] = useState([{ productId: '', qty: '' }]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const eligible = (products.data ?? []).filter((p) => p.status === 'Published');
  const parsed = lines.map((l) => ({ productId: l.productId, qty: parseInt(l.qty, 10) || 0 })).filter((l) => l.productId);
  const units = parsed.reduce((s, l) => s + l.qty, 0);

  const setLine = (i, k, v) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const asn = await createInboundShipment({ warehouseId, expectedAt, lines: parsed });
      setCreated(asn);
      setLines([{ productId: '', qty: '' }]);
      toast(`Shipment ${asn.id} booked.`);
      shipments.reload();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalPage title="Send stock to Martify" description="Book a delivery to a Martify warehouse so we can store, pick and ship your products.">
      {created && (
        <div role="status" className="flex flex-col sm:flex-row sm:items-center gap-md rounded-md border border-primary bg-muted/50 p-lg animate-fade-in">
          <Icon name="task_alt" className="text-hero-display-mobile text-primary" />
          <div className="flex-1">
            <p className="font-body text-body-medium text-on-surface">Shipment {created.id} booked for {formatDate(created.expectedAt)}</p>
            <p className="font-body text-body-sm text-logo-slate">Write <strong className="tabular-nums">{created.id}</strong> on every box. Products without a barcode get a Martify label at the warehouse.</p>
          </div>
          <Button variant="secondary" size="sm" icon="print" onClick={() => window.print()}>Print box labels</Button>
        </div>
      )}

      <form onSubmit={submit} noValidate className="bg-surface border border-border rounded-md p-lg sm:p-xl space-y-lg">
        <h2 className="font-title text-title-md text-on-surface">New inbound shipment</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
          <Field as="select" label="Destination warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {WAREHOUSES.map((w) => <option key={w.id} value={w.id} disabled={!w.active}>{w.name}, {w.city}{w.active ? '' : ' (opening later)'}</option>)}
          </Field>
          <Field type="date" label="Expected delivery date" min={tomorrow()} value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} />
        </div>

        <fieldset className="space-y-sm">
          <legend className="font-label text-label text-logo-slate mb-sm">Products and quantities</legend>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_96px_auto] gap-sm items-end">
              <Field as="select" label={`Product ${i + 1}`} value={l.productId} onChange={(e) => setLine(i, 'productId', e.target.value)}>
                <option value="">Choose a product</option>
                {eligible.map((p) => <option key={p.id} value={p.id} disabled={lines.some((x, j) => j !== i && x.productId === p.id)}>{p.name} ({p.sku})</option>)}
              </Field>
              <Field label="Units" inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value.replace(/\D/g, ''))} />
              <button type="button" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [{ productId: '', qty: '' }]))} aria-label={`Remove product ${i + 1}`} className="mb-[6px] w-10 h-10 inline-flex items-center justify-center rounded-full text-logo-slate hover:text-error hover:bg-muted">
                <Icon name="close" />
              </button>
            </div>
          ))}
          {lines.length < eligible.length && (
            <Button variant="link" icon="add" onClick={() => setLines((ls) => [...ls, { productId: '', qty: '' }])}>Add another product</Button>
          )}
        </fieldset>

        <dl className="grid grid-cols-2 gap-md rounded-md bg-muted p-lg font-body text-body-sm">
          <div><dt className="font-label text-label text-logo-slate">Total units</dt><dd className="font-title text-body-medium tabular-nums">{units}</dd></div>
          <div><dt className="font-label text-label text-logo-slate">Estimated handling fees</dt><dd className="font-title text-body-medium tabular-nums">{formatRand(estimateHandling(parsed))}</dd></div>
        </dl>
        {err && <p role="alert" className="font-body text-body-sm text-error">{err}</p>}
        <div className="flex justify-end"><Button type="submit" loading={busy} icon="event_available">Book shipment</Button></div>
      </form>

      <section className="bg-surface border border-border rounded-md overflow-hidden">
        <h2 className="font-title text-title-md text-on-surface px-lg py-md border-b border-border">Recent inbound shipments</h2>
        {shipments.loading ? <div className="p-lg"><Skeleton className="h-24" /></div> : (
          <ul className="divide-y divide-border">
            {shipments.data.map((s) => {
              const sent = s.lines.reduce((t, l) => t + l.qty, 0);
              const got = s.lines.reduce((t, l) => t + l.received, 0);
              const dmg = s.lines.reduce((t, l) => t + l.damaged, 0);
              return (
                <li key={s.id} className="grid grid-cols-[1fr_auto] gap-x-lg gap-y-xs px-lg py-md">
                  <div className="min-w-0">
                    <p className="font-body text-body-medium tabular-nums">{s.id}</p>
                    <p className="font-label text-label text-logo-slate truncate">{s.lines.map((l) => productById[l.productId]?.name).join(', ')}</p>
                  </div>
                  <StatusBadge status={s.status} size="sm" />
                  <p className="col-span-2 font-body text-body-sm text-logo-slate tabular-nums">
                    {WAREHOUSES.find((w) => w.id === s.warehouseId)?.name} · expected {formatDate(s.expectedAt)} · {sent} sent{got ? `, ${got} received` : ''}{dmg ? `, ${dmg} damaged` : ''}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </PortalPage>
  );
}
