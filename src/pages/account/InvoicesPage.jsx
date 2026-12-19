import { useMemo, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getInvoices } from '../../services/accountApi';
import { formatDate, formatRand } from '../../utils/format';

/**
 * Invoices & tax receipts (Stitch "Invoices"). One tax invoice per vendor sub-order,
 * issued in the vendor's name with Martify as agent; VAT only for VAT-registered vendors.
 */
export default function InvoicesPage() {
  usePageTitle('Invoices');
  const { data, loading } = useAsync(() => getInvoices(), []);
  const years = useMemo(() => [...new Set((data ?? []).map((i) => String(new Date(i.date).getFullYear())))].sort().reverse(), [data]);
  const [year, setYear] = useState(null);
  const activeYear = year ?? years[0];
  const list = (data ?? []).filter((i) => String(new Date(i.date).getFullYear()) === activeYear);
  const [open, setOpen] = useState(null);

  return (
    <AccountPage title="Invoices & tax receipts" description="A tax invoice for every vendor shipment, issued in the vendor's name.">
      {years.length > 1 && <Tabs tabs={years.map((y) => ({ value: y, label: y }))} value={activeYear} onChange={setYear} />}
      {loading ? (
        <Skeleton className="h-48" />
      ) : !list.length ? (
        <EmptyState icon="receipt_long" title="No invoices yet" />
      ) : (
        <ul className="bg-surface border border-border rounded-md divide-y divide-border overflow-hidden">
          {list.map((inv) => (
            <li key={inv.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[1.2fr_1fr_1fr_auto_auto] items-center gap-x-lg gap-y-xs p-lg">
              <div className="min-w-0">
                <p className="font-body text-body-medium tabular-nums">{inv.id}</p>
                <p className="font-label text-label text-logo-slate">Order #{inv.orderId} · {formatDate(inv.date)}</p>
              </div>
              <p className="hidden md:block font-body text-body-sm text-on-surface truncate">{inv.vendorName}</p>
              <p className="hidden md:block font-body text-body-sm text-logo-slate truncate">{inv.paymentMethod}</p>
              <p className="font-body text-body-medium tabular-nums text-right">{formatRand(inv.total)}</p>
              <Button variant="secondary" size="sm" className="col-span-2 md:col-span-1 justify-self-start md:justify-self-end" onClick={() => setOpen(inv)}>View</Button>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `Tax invoice ${open.id}` : 'Invoice'} size="lg"
        footer={<div className="flex justify-end gap-sm"><Button variant="ghost" onClick={() => setOpen(null)}>Close</Button><Button icon="print" onClick={() => window.print()}>Print or save as PDF</Button></div>}
      >
        {open && (
          <article className="font-body text-body-sm text-on-surface space-y-lg">
            <header className="flex flex-wrap justify-between gap-lg">
              <div>
                <p className="font-title text-title-md">{open.vendorVatNo ? 'Tax invoice' : 'Invoice'}</p>
                <p className="text-logo-slate">{open.id} · {formatDate(open.date)}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{open.vendorName}</p>
                <p className="text-logo-slate">{open.vendorVatNo ? `VAT no. ${open.vendorVatNo}` : 'Not VAT registered'}</p>
                <p className="text-logo-slate">Sold via Martify (as agent)</p>
              </div>
            </header>
            <table className="w-full text-left">
              <thead className="border-b border-border font-label text-label text-logo-slate"><tr><th className="py-sm font-normal">Item</th><th className="py-sm font-normal text-right">Qty</th><th className="py-sm font-normal text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-border">
                {open.items.map((i) => <tr key={i.productId}><td className="py-sm">{i.name}{i.variant && <span className="text-logo-slate"> · {i.variant}</span>}</td><td className="py-sm text-right tabular-nums">{i.qty}</td><td className="py-sm text-right tabular-nums">{formatRand(i.price * i.qty)}</td></tr>)}
              </tbody>
            </table>
            <dl className="ml-auto max-w-xs space-y-xs">
              {open.vat > 0 && <div className="flex justify-between text-logo-slate"><dt>Includes VAT (15%)</dt><dd className="tabular-nums">{formatRand(open.vat)}</dd></div>}
              <div className="flex justify-between font-title text-body-medium pt-xs border-t border-border"><dt>Total</dt><dd className="tabular-nums">{formatRand(open.total)}</dd></div>
            </dl>
            <p className="font-label text-label text-logo-slate">Paid by {open.paymentMethod}. Demo invoice: VAT numbers are placeholders.</p>
          </article>
        )}
      </Modal>
    </AccountPage>
  );
}
