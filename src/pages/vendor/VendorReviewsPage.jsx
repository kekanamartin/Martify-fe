import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PortalPage from '../../components/portal/PortalPage';
import AsyncState from '../../components/ui/AsyncState';
import EmptyState from '../../components/ui/EmptyState';
import Rating from '../../components/ui/Rating';
import { shopApi } from '../../services/shopApi';
import { formatDate } from '../../utils/format';

/** Vendor › Customer reviews: published reviews of your own products. */
export default function VendorReviewsPage() {
  usePageTitle('Customer Reviews');
  const query = useAsync(() => shopApi.vendorReviews(), []);
  return (
    <PortalPage title="Customer reviews" description="Published reviews from customers who received your products.">
      <AsyncState query={query}>
        {({ items }) => {
          if (!items.length) return <EmptyState icon="star" title="No reviews yet">Reviews appear here after customers receive your products and an admin approves their review.</EmptyState>;
          const avg = items.reduce((s, r) => s + r.rating, 0) / items.length;
          return (
            <>
              <div className="flex items-center gap-lg bg-surface border border-border rounded-md p-lg">
                <span className="font-display text-hero-display text-on-surface">{avg.toFixed(1)}</span>
                <div><Rating value={avg} showStars /><p className="font-body text-body-sm text-logo-slate">{items.length} published {items.length === 1 ? 'review' : 'reviews'}</p></div>
              </div>
              <ul className="space-y-md">
                {items.map((r) => (
                  <li key={r.id} className="bg-surface border border-border rounded-md p-lg">
                    <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
                      <p className="font-title text-body-medium text-on-surface">{r.productName}</p>
                      <span className="font-label text-label text-logo-slate">{r.author} · {formatDate(r.createdAt)}</span>
                    </div>
                    <Rating value={r.rating} showStars className="mb-xs" />
                    <p className="font-title text-body-medium">{r.title}</p>
                    <p className="font-body text-body-sm text-on-surface">{r.body}</p>
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </AsyncState>
    </PortalPage>
  );
}
