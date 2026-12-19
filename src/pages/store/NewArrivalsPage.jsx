import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PromoHero from '../../components/ecommerce/PromoHero';

/** New Arrivals, newest first. */
export default function NewArrivalsPage() {
  usePageTitle('New Arrivals');
  return (
    <main className="flex-1">
      <PromoHero tone="muted" eyebrow="Fresh drops · December 2026" title="New Arrivals">
        The latest releases from Martify&apos;s independent vendors, added daily.
      </PromoHero>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl">
        <CatalogView fixed={{ collection: 'new', sort: 'newest' }} showFilters={false} />
      </section>
    </main>
  );
}
