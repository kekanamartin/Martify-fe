import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import useAction from '../../hooks/useAction';
import { shopApi } from '../../services/shopApi';
import { formatDate, formatRand } from '../../utils/format';

/** Account › Invoices: one invoice per paid parcel, with PDF download. */
export default function InvoicesPage() {
  usePageTitle('Invoices');
  const query = useAsync(() => shopApi.invoices(), []);
  const [run, busyKey] = useAction();
  return (
    <AccountPage title="Invoices" description="One invoice for each paid parcel, issued in the vendor's name with Martify as agent.">
      <AsyncState query={query}>
        {({ items }) => items.length === 0 ? (
          <EmptyState icon="receipt_long" title="No invoices yet" action={<Button to="/shop">Start shopping</Button>}>An invoice appears here as soon as an order is paid.</EmptyState>
        ) : (
          <ul className="divide-y divide-border bg-surface border border-border rounded-md">
            {items.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-md px-lg py-md">
                <div className="min-w-0">
                  <p className="font-title text-body-medium text-on-surface tabular-nums">{inv.invoiceNumber} <Badge tone={inv.vatRegistered ? 'info' : 'outline'} size="sm" className="ml-xs">{inv.title}</Badge></p>
                  <p className="font-label text-label text-logo-slate">{inv.vendorName} · Order {inv.orderNumber} · {formatDate(inv.issuedAt)}</p>
                </div>
                <div className="flex items-center gap-md">
                  <span className="text-right font-body text-body-sm tabular-nums">{formatRand(inv.amount)}{inv.vatRegistered && <span className="block font-label text-label text-logo-slate">VAT {formatRand(inv.vatTotal)}</span>}</span>
                  <Button variant="secondary" size="sm" icon="download" loading={busyKey === inv.id} onClick={() => run(inv.id, () => shopApi.invoicePdf(inv.id), 'Invoice downloaded.')}>PDF</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncState>
    </AccountPage>
  );
}
