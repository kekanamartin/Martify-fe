import usePageTitle from '../../hooks/usePageTitle';
import PromotionList from '../../components/ecommerce/PromotionList';
import Button from '../../components/ui/Button';

/** Special Offers: longer promotions that vendors propose and Martify approves, from live promotions. */
export default function SpecialOffersPage() {
  usePageTitle('Special Offers');
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="flex flex-wrap items-end justify-between gap-md mb-2xl">
        <div>
          <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-xs">Special Offers</h1>
          <p className="font-body text-body text-logo-slate">Vendor and Martify offers that run for a few days or weeks.</p>
        </div>
        <Button variant="secondary" to="/retail-points" icon="storefront">Find a Retail Point</Button>
      </div>
      <PromotionList type="special-offers" emptyTitle="No special offers right now" emptyText="There are no Special Offers running at the moment. Check back soon." />
    </main>
  );
}
