import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PromoHero from '../../components/ecommerce/PromoHero';
import CountdownTimer from '../../components/ecommerce/CountdownTimer';
import FlashDealCard from '../../components/ecommerce/FlashDealCard';
import { ProductCardSkeleton } from '../../components/ui/Skeleton';
import { getOneDayOnly } from '../../services/apiStubs';

/** One Day Only: 24-hour price with a countdown and stock progress (Q26). */
export default function OneDayOnlyPage() {
  usePageTitle('One Day Only');
  const { data, loading } = useAsync(() => getOneDayOnly(), []);
  return (
    <main className="flex-1">
      <PromoHero
        tone="secondary"
        eyebrow="24-hour flash event"
        title="One Day Only"
        aside={data && <div className="bg-on-secondary/10 border border-on-secondary/20 rounded-md px-xl py-lg"><p className="font-label text-label opacity-75 mb-sm">Ends at midnight</p><CountdownTimer endsAt={data.endsAt} tone="dark" /></div>}
      >
        Limited-quantity markdowns that end at midnight or when the vendor&apos;s allocation sells out.
      </PromoHero>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md sm:gap-xl items-stretch">
          {loading ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />) : data.items.map((p, i) => <FlashDealCard key={p.id} product={p} index={i} />)}
        </div>
      </section>
    </main>
  );
}
