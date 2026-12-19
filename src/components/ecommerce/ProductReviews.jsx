import { useState } from 'react';
import PropTypes from 'prop-types';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Rating from '../ui/Rating';
import Skeleton from '../ui/Skeleton';
import useAsync from '../../hooks/useAsync';
import { shopApi } from '../../services/shopApi';
import { formatDate } from '../../utils/format';

/** Published reviews of a product with the rating summary, from GET /products/:id/reviews. */
export default function ProductReviews({ productId }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => shopApi.productReviews(productId, { page, pageSize: 5 }), [productId, page]);

  if (error) return <EmptyState icon="cloud_off" title="We could not load the reviews" action={<Button onClick={reload}>Try again</Button>}>{error.message}</EmptyState>;
  if (loading && !data) return <div className="space-y-md" aria-busy="true"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-24 w-full" /></div>;
  const { items, summary, pages } = data;
  if (summary.reviewCount === 0) {
    return <EmptyState icon="rate_review" title="No reviews yet">Only customers who received this product can review it. Be the first once yours arrives.</EmptyState>;
  }
  return (
    <div className="space-y-lg">
      <div className="flex flex-wrap items-center gap-lg">
        <span className="font-display text-hero-display text-on-surface">{summary.rating.toFixed(1)}</span>
        <div>
          <Rating value={summary.rating} showStars />
          <p className="font-body text-body-sm text-logo-slate">Based on {summary.reviewCount} {summary.reviewCount === 1 ? 'review' : 'reviews'}</p>
        </div>
        <ul className="flex-1 min-w-[200px] space-y-xs" aria-label="Rating breakdown">
          {[5, 4, 3, 2, 1].map((n) => {
            const count = summary.distribution?.[n] ?? 0;
            const pct = summary.reviewCount ? (count / summary.reviewCount) * 100 : 0;
            return (
              <li key={n} className="flex items-center gap-sm font-label text-label text-logo-slate">
                <span className="w-8 tabular-nums">{n} ★</span>
                <span className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden"><span className="block h-full bg-primary" style={{ width: `${pct}%` }} /></span>
                <span className="w-8 text-right tabular-nums">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {items.map((r) => (
        <article key={r.id} className="border-t border-border pt-lg">
          <div className="flex items-center justify-between gap-md mb-xs">
            <p className="font-title text-body-medium text-on-surface">{r.author} {r.verifiedBuyer && <Badge tone="info" size="sm" className="ml-sm">Verified buyer</Badge>}</p>
            <span className="font-label text-label text-logo-slate">{formatDate(r.createdAt)}</span>
          </div>
          <Rating value={r.rating} showStars className="mb-sm" />
          <p className="font-title text-body-medium text-on-surface">{r.title}</p>
          <p className="font-body text-body-sm text-on-surface">{r.body}</p>
        </article>
      ))}
      {pages > 1 && (
        <div className="flex items-center gap-md">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="font-label text-label text-logo-slate">Page {page} of {pages}</span>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <p className="font-label text-label text-logo-slate">Only customers who received this product can review it.</p>
    </div>
  );
}

ProductReviews.propTypes = { productId: PropTypes.string.isRequired };
