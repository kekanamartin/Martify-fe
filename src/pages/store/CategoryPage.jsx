import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { categoryById } from '../../data/mockCategories';

/** Category page: hero banner, subcategory strip and the category's products (Stitch "Category"). */
export default function CategoryPage() {
  const { categorySlug } = useParams();
  const category = categoryById[categorySlug];
  usePageTitle(category?.name ?? 'Category');

  if (!category) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="category" title="Category not found" action={<Button to="/shop">Browse all products</Button>}>That category does not exist or has moved.</EmptyState>
      </main>
    );
  }

  const count = (sub) => (sub ? category.subcategories.find((s) => s.id === sub)?.productCount : category.productCount) ?? 0;

  return (
    <main className="flex-1">
      {/* Category Hero Banner */}
      <section className="max-w-7xl mx-auto px-lg sm:px-xl pt-xl lg:pt-2xl">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, { label: category.name }]} />
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-md overflow-hidden bg-primary text-on-primary animate-rise-in">
          <div className="lg:col-span-6 flex flex-col justify-center p-xl sm:p-2xl lg:p-3xl">
            <span className="self-start inline-flex rounded-full bg-surface text-primary px-md py-xs font-label text-label mb-md">{count()} products</span>
            <h1 className="font-display text-hero-display-mobile sm:text-hero-display mb-md">{category.name}</h1>
            <p className="font-body text-body opacity-90 max-w-md">{category.tagline}, from verified South African vendors. Delivered home or collected at a Retail Point.</p>
          </div>
          {category.image && (
            <div className="lg:col-span-6 min-h-[220px] lg:min-h-[320px]">
              <img src={category.image} alt="" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </section>

      {/* Subcategories Strip */}
      {category.subcategories.length > 0 && (
        <section className="max-w-7xl mx-auto px-lg sm:px-xl pt-2xl">
          <h2 className="font-title text-title-md text-on-surface mb-md">Browse subcategories</h2>
          <div className="flex gap-md overflow-x-auto scrollbar-none pb-xs -mx-lg px-lg sm:mx-0 sm:px-0">
            {category.subcategories.map((s) => (
              <Link key={s.id} to={`/category/${category.id}/${s.id}`} className="shrink-0 min-w-[180px] flex flex-col gap-xs rounded-md border border-border bg-surface px-lg py-md hover:border-primary transition-colors duration-state-change">
                <span className="font-title text-body-medium text-on-surface">{s.name}</span>
                <span className="font-label text-label text-logo-slate">{count(s.id)} items</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Curated Category Grid */}
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl">
        <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl">Popular in {category.name}</h2>
        <CatalogView fixed={{ category: category.id }} emptyTitle="New products are on the way" />
      </section>
    </main>
  );
}
