import PropTypes from 'prop-types';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import ProductGrid from './ProductGrid';
import Badge from '../ui/Badge';
import useAsync from '../../hooks/useAsync';
import { shopApi } from '../../services/shopApi';
import { formatDateTime } from '../../utils/format';

/** Live promotions of one kind with their products, from GET /promotions. Handles loading, empty and error. */
export default function PromotionList({ type, emptyTitle, emptyText }) {
  const { data, loading, error, reload } = useAsync(() => shopApi.promotions(type), [type]);
  if (error) return <EmptyState icon="cloud_off" title="We could not load these offers" action={<Button onClick={reload}>Try again</Button>}>{error.message}</EmptyState>;
  if (loading && !data) return <ProductGrid products={[]} loading skeletons={4} />;
  if (!data.items.length) return <EmptyState icon="sell" title={emptyTitle} action={<Button to="/shop">Browse all products</Button>}>{emptyText}</EmptyState>;
  return (
    <div className="space-y-2xl">
      {data.items.map((promo) => (
        <section key={promo.id} aria-label={promo.title}>
          <div className="flex flex-wrap items-end justify-between gap-md mb-lg">
            <div>
              <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{promo.title}</h2>
              {promo.description && <p className="font-body text-body text-logo-slate">{promo.description}</p>}
            </div>
            <Badge tone="promo">Ends {formatDateTime(promo.endsAt)}</Badge>
          </div>
          <ProductGrid products={promo.products.map((p) => ({ ...p, promotion: p.promotion ?? { type: promo.type, title: promo.title, endsAt: promo.endsAt } }))} />
        </section>
      ))}
    </div>
  );
}

PromotionList.propTypes = { type: PropTypes.string.isRequired, emptyTitle: PropTypes.string.isRequired, emptyText: PropTypes.string };
