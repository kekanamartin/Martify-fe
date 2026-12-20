import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PromoHero from '../../components/ecommerce/PromoHero';
import CountdownTimer from '../../components/ecommerce/CountdownTimer';
import FlashDealCard from '../../components/ecommerce/FlashDealCard';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { ProductCardSkeleton } from '../../components/ui/Skeleton';
import { promotionProducts, shopApi } from '../../services/shopApi';

/** One Day Only: a 24-hour price with a countdown and a stock bar, from live promotions. */
export default function OneDayOnlyPage() {
  usePageTitle('One Day Only');
  const { data, loading, error, reload } = useAsync(() => shopApi.promotions('one-day-only'), []);
  const items = data ? promotionProducts(data.items) : [];
  const endsAt = data?.items.map((p) => p.endsAt).sort()[0];
  return (
    <main className="flex-1">
      <PromoHero
        tone="secondary"
        eyebrow="24-hour flash event"
        title="One Day Only"
        aside={endsAt && <div className="bg-on-secondary/10 border border-on-secondary/20 rounded-md px-xl py-lg"><p className="font-label text-label opacity-75 mb-sm">Ends in</p><CountdownTimer endsAt={endsAt} tone="dark" /></div>}
      >
        Limited-quantity prices that end after 24 hours or when the allocation sells out.
      </PromoHero>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
        {error ? (
          <EmptyState icon="cloud_off" title="We could not load these deals" action={<Button onClick={reload}>Try again</Button>}>{error.message}</EmptyState>
        ) : !loading && items.length === 0 ? (
          <EmptyState icon="bolt" title="No flash deals right now" action={<Button to="/deals/today">See Today&apos;s Deals</Button>}>There is no One Day Only offer running at the moment.</EmptyState>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-xl items-stretch">
            {loading ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />) : items.map((p, i) => <FlashDealCard key={p.id} product={p} index={i} />)}
          </div>
        )}
      </section>
    </main>
  );
}
