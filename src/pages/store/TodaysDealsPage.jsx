import usePageTitle from '../../hooks/usePageTitle';
import PromoHero from '../../components/ecommerce/PromoHero';
import PromotionList from '../../components/ecommerce/PromotionList';
import Button from '../../components/ui/Button';

/** Today's Deals: daily markdowns chosen by Martify, from live promotions. */
export default function TodaysDealsPage() {
  usePageTitle("Today's Deals");
  return (
    <main className="flex-1">
      <PromoHero
        eyebrow="Daily markdowns"
        title="Today's Deals"
        aside={<Button variant="inverse" iconRight="arrow_forward" to="/deals/one-day-only">See One Day Only flash drops</Button>}
      >
        Price drops from verified Martify vendors. Each deal shows its end time.
      </PromoHero>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl">
        <PromotionList type="todays-deals" emptyTitle="No deals today" emptyText="There are no Today's Deals running right now. Check back soon." />
      </section>
    </main>
  );
}
