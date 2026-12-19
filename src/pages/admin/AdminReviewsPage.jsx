import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import ReasonModal from '../../components/portal/ReasonModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Rating from '../../components/ui/Rating';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getModerationReviews, moderateReview } from '../../services/adminApi';
import { formatDateTime } from '../../utils/format';

const REMOVE = ['Contains personal or contact details', 'Offensive language', 'Not about the product', 'Spam or advertising', 'Suspected fake review'];

/** Reviews moderation (Stitch "Reviews Moderation"). Reviews go live only after approval. */
export default function AdminReviewsPage() {
  usePageTitle('Reviews');
  const { data, loading, reload } = useAsync(() => getModerationReviews(), []);
  const [run, busy] = useAction();
  const [tab, setTab] = useState('queue');
  const [removing, setRemoving] = useState(null);
  const all = data ?? [];
  const list = all.filter((r) => (tab === 'queue' ? r.status === 'Awaiting moderation' : tab === 'flagged' ? r.flags.length > 0 && r.status !== 'Removed' : r.status === 'Published'));

  return (
    <PortalPage title="Reviews" description="Approve reviews before they appear. Low ratings are not a reason to remove a review.">
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'queue', label: `To moderate (${all.filter((r) => r.status === 'Awaiting moderation').length})` },
        { value: 'flagged', label: `Flagged (${all.filter((r) => r.flags.length && r.status !== 'Removed').length})` },
        { value: 'live', label: 'Published' },
      ]} />
      {loading ? <Skeleton className="h-64" /> : list.length === 0 ? <EmptyState icon="rate_review" title="Nothing here" /> : (
        <ul className="space-y-md">
          {list.map((r) => (
            <li key={r.id} className="bg-surface border border-border rounded-md p-lg space-y-sm">
              <div className="flex flex-wrap items-center gap-sm justify-between">
                <Rating value={r.rating} showStars />
                <span className="font-label text-label text-logo-slate">{r.customer} · {formatDateTime(r.at)}</span>
              </div>
              <p className="font-body text-body-medium text-on-surface">{r.title}</p>
              <p className="font-body text-body-sm">{r.body}</p>
              <p className="font-label text-label text-logo-slate">{r.product} · {r.vendor}</p>
              <div className="flex flex-wrap items-center gap-sm">
                <StatusBadge status={r.status} size="sm" />
                {r.flags.map((f) => <Badge key={f} tone="danger" size="sm">{f}</Badge>)}
              </div>
              <div className="flex gap-sm pt-xs">
                {r.status === 'Awaiting moderation' && <Button size="sm" loading={busy === r.id} onClick={async () => { if (await run(r.id, () => moderateReview(r.id, 'Published'), 'Review published.')) reload(); }}>Approve</Button>}
                <Button size="sm" variant="secondary" onClick={() => setRemoving(r)}>Remove</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ReasonModal open={Boolean(removing)} onClose={() => setRemoving(null)} title="Remove this review?" description="The customer is told why." options={REMOVE} confirmLabel="Remove review" busy={busy === 'rm'}
        onConfirm={async (reason) => { if (await run('rm', () => moderateReview(removing.id, 'Removed', reason), 'Review removed.')) { setRemoving(null); reload(); } }} />
    </PortalPage>
  );
}
