import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import AccountPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Tabs from '../../components/ui/Tabs';
import { shopApi } from '../../services/shopApi';
import { PAYMENT_LABELS, paymentTone, statusTone } from '../../utils/status';
import { formatDate, formatRand, plural } from '../../utils/format';

const FILTERS = [
  { value: '', label: 'All orders' },
  { value: 'PENDING_PAYMENT', label: 'Awaiting payment' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

/** Account › My Orders: the customer's orders from the API, paged, with a status filter. */
export default function MyOrdersPage() {
  usePageTitle('My Orders');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useAsync(() => shopApi.orders({ status, page, pageSize: 10 }), [status, page]);

  return (
    <AccountPage title="My Orders" description="Every order you have placed, newest first.">
      <Tabs tabs={FILTERS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <AsyncState query={query}>
        {(data) => data.items.length === 0 ? (
          <EmptyState icon="receipt_long" title={status ? 'No orders with this status' : 'No orders yet'} action={<Button to="/shop">Start shopping</Button>}>
            {status ? 'Try another filter.' : 'Your orders will show up here after you check out.'}
          </EmptyState>
        ) : (
          <>
            <ul className="space-y-md">
              {data.items.map((o, i) => (
                <li key={o.orderNumber} className="stagger-item bg-surface border border-border rounded-md p-lg sm:p-xl hover:border-primary transition-colors duration-state-change" style={{ '--i': i }}>
                  <div className="flex flex-wrap items-start justify-between gap-md mb-md">
                    <div>
                      <p className="font-title text-body-medium text-on-surface tabular-nums">Order {o.orderNumber}</p>
                      <p className="font-label text-label text-logo-slate">Placed {formatDate(o.placedAt)} · {o.deliveryMethod === 'RETAIL_POINT' ? 'Retail Point collection' : 'Home delivery'} · {plural(o.parcelCount, 'parcel')}</p>
                    </div>
                    <div className="flex gap-xs"><Badge tone={statusTone(o.status)}>{o.statusLabel}</Badge><Badge tone={paymentTone(o.paymentState)}>{PAYMENT_LABELS[o.paymentState]}</Badge></div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-md">
                    <div className="flex -space-x-sm">
                      {o.images.slice(0, 4).map((src) => <img key={src} src={src} alt="" className="w-12 h-12 rounded-full border-2 border-surface object-cover bg-muted" />)}
                      {o.itemCount > 4 && <span className="w-12 h-12 rounded-full border-2 border-surface bg-muted inline-flex items-center justify-center font-label text-label">+{o.itemCount - 4}</span>}
                    </div>
                    <div className="flex items-center gap-lg">
                      <span className="font-title text-title-md tabular-nums">{formatRand(o.total)}</span>
                      <Button variant="secondary" size="sm" to={`/account/orders/${o.orderNumber}`}>View details</Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </AsyncState>
    </AccountPage>
  );
}
