import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { decideVendorReturn, getVendorReturns } from '../../services/vendorApi';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRand } from '../../utils/format';

/**
 * Vendor returns (Stitch "Returns Management"). Returns travel Retail Point → DC, where
 * they are inspected. The vendor then chooses to restock the item or record it as damaged.
 */
export default function VendorReturnsPage() {
  usePageTitle('Returns');
  const { toast } = useToast();
  const { data, loading, reload } = useAsync(() => getVendorReturns(), []);
  const [tab, setTab] = useState('open');
  const [busy, setBusy] = useState(null);
  const list = (data ?? []).filter((r) => (tab === 'open' ? r.status !== 'Closed' : r.status === 'Closed'));

  const decide = async (r, decision) => {
    setBusy(r.id + decision);
    try {
      await decideVendorReturn(r.id, decision);
      toast(decision === 'Restock' ? `${r.name} goes back into warehouse stock.` : 'Recorded as damaged stock.');
      reload();
    } catch (ex) {
      toast(ex.message, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <PortalPage title="Returns" description="Returns are checked at the Martify distribution centre before they come back to you.">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]} />
      {loading ? <Skeleton className="h-48" /> : list.length === 0 ? <EmptyState icon="assignment_return" title="No returns here" /> : (
        <ul className="space-y-md">
          {list.map((r, i) => (
            <li key={r.id} className="stagger-item bg-surface border border-border rounded-md p-lg grid grid-cols-1 md:grid-cols-[1fr_auto] gap-md" style={{ '--i': i }}>
              <div className="space-y-xs min-w-0">
                <div className="flex flex-wrap items-center gap-sm">
                  <p className="font-body text-body-medium tabular-nums">{r.id}</p>
                  <StatusBadge status={r.status} size="sm" />
                </div>
                <p className="font-body text-body-sm text-on-surface">{r.name} ×{r.qty} · {formatRand(r.value)} · order {r.orderId}</p>
                <p className="font-body text-body-sm text-logo-slate">Reason: {r.reason} · requested {formatDate(r.requestedAt)}</p>
                {r.inspection && <p className="font-body text-body-sm text-on-surface">DC inspection: {r.inspection}</p>}
                {r.decision && <p className="font-body text-body-sm text-on-surface">Your decision: {r.decision}</p>}
              </div>
              {r.status === 'Inspected at DC' && !r.decision && (
                <div className="flex flex-wrap md:flex-col gap-sm md:items-stretch">
                  <Button size="sm" icon="inventory" loading={busy === r.id + 'Restock'} onClick={() => decide(r, 'Restock')}>Restock</Button>
                  <Button size="sm" variant="secondary" loading={busy === r.id + 'Damaged stock'} onClick={() => decide(r, 'Damaged stock')}>Record as damaged</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </PortalPage>
  );
}
