import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import ReasonModal from '../../components/portal/ReasonModal';
import AsyncState from '../../components/ui/AsyncState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Rating from '../../components/ui/Rating';
import Tabs from '../../components/ui/Tabs';
import { shopApi } from '../../services/shopApi';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

/** Admin › Reviews: approve or reject customer reviews. */
export default function AdminReviewsPage() {
  usePageTitle('Reviews');
  const { toast } = useToast();
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const query = useAsync(() => shopApi.adminReviews({ status, page, pageSize: 10 }), [status, page]);
  const [rejecting, setRejecting] = useState(null);
  const [busy, setBusy] = useState(null);

  const decide = async (r, decision, note) => {
    setBusy(r.id);
    try {
      await shopApi.adminModerateReview(r.id, { status: decision, note });
      toast(decision === 'PUBLISHED' ? 'Review published.' : 'Review rejected. The customer was told.');
      setRejecting(null);
      query.reload();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <PortalPage title="Reviews" description="Reviews come only from customers who received the product. Approve them before they show on the store.">
      <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} tabs={[{ value: 'PENDING', label: 'Waiting' }, { value: 'PUBLISHED', label: 'Published' }, { value: 'REJECTED', label: 'Rejected' }]} />
      <AsyncState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon="rate_review" title={status === 'PENDING' ? 'No reviews waiting' : 'No reviews here'}>New reviews appear here after customers write them.</EmptyState> : (
          <>
            <ul className="space-y-md">
              {data.items.map((r) => (
                <li key={r.id} className="bg-surface border border-border rounded-md p-lg">
                  <div className="flex flex-wrap items-start justify-between gap-md mb-xs">
                    <div>
                      <p className="font-title text-body-medium text-on-surface">{r.productName} <span className="font-body text-logo-slate">· {r.vendorName}</span></p>
                      <p className="font-label text-label text-logo-slate">{r.author.name} ({r.author.email}){r.verifiedPurchase && ' · Verified purchase'} · {formatDateTime(r.createdAt)}</p>
                    </div>
                    <Badge tone={r.status === 'PUBLISHED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'outline'} size="sm">{r.status.toLowerCase()}</Badge>
                  </div>
                  <Rating value={r.rating} showStars className="mb-xs" />
                  <p className="font-title text-body-medium">{r.title}</p>
                  <p className="font-body text-body-sm text-on-surface">{r.body}</p>
                  {r.moderationNote && <p className="mt-xs font-label text-label text-error">Rejected: {r.moderationNote}</p>}
                  {r.status === 'PENDING' && (
                    <div className="flex gap-sm mt-md">
                      <Button size="sm" icon="check" loading={busy === r.id} onClick={() => decide(r, 'PUBLISHED')}>Publish</Button>
                      <Button size="sm" variant="secondary" icon="close" onClick={() => setRejecting(r)}>Reject</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </AsyncState>
      <ReasonModal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title="Reject this review?" description="The customer is told why. A reason is required." confirmLabel="Reject review" onConfirm={(note) => decide(rejecting, 'REJECTED', note)} busy={Boolean(busy)} />
    </PortalPage>
  );
}
