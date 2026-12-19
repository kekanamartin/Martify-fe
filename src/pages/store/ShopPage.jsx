import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PageHeading from '../../components/ecommerce/PageHeading';
import { categories } from '../../data/mockCategories';

/** Shop All Products: the full catalogue with filters (Stitch "Shop All Products"). */
export default function ShopPage() {
  usePageTitle('Shop All Products');
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading crumbs={[{ label: 'Home', to: '/' }, { label: 'Shop All Products' }]} title="All Products">
        {categories.reduce((n, c) => n + (c.productCount ?? 0), 0)} products from verified South African vendors
      </PageHeading>
      <CatalogView />
    </main>
  );
}
