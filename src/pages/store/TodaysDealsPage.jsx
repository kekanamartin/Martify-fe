import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PromoHero from '../../components/ecommerce/PromoHero';
import Button from '../../components/ui/Button';

/** Today's Deals: daily markdowns chosen by Martify (Q26). */
export default function TodaysDealsPage() {
  usePageTitle("Today's Deals");
  return (
    <main className="flex-1">
      <PromoHero
        eyebrow="Daily markdowns · Refreshed at midnight"
        title="Today's Deals"
        aside={<Button variant="inverse" iconRight="arrow_forward" to="/deals/one-day-only">See One Day Only flash drops</Button>}
      >
        Price drops on audio, stoneware and home essentials from verified Martify vendors.
      </PromoHero>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl">
        <CatalogView fixed={{ collection: 'deal', sort: 'featured' }} showFilters={false} />
      </section>
    </main>
  );
}
