import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PageHeading from '../../components/ecommerce/PageHeading';

/** Best Sellers, ranked by units sold. */
export default function BestSellersPage() {
  usePageTitle('Best Sellers');
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading crumbs={[{ label: 'Home', to: '/' }, { label: 'Best Sellers' }]} title="Martify Best Sellers">
        Our most-purchased, top-rated products, based on verified customer orders.
      </PageHeading>
      <CatalogView fixed={{ collection: 'best-seller', sort: 'best-selling' }} showFilters={false} />
    </main>
  );
}
