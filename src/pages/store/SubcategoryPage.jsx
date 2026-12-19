import { Link, useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PageHeading from '../../components/ecommerce/PageHeading';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { categoryById } from '../../data/mockCategories';
import { cx } from '../../utils/format';

/** Subcategory page with sibling pills (Stitch "Subcategory"). */
export default function SubcategoryPage() {
  const { categorySlug, subSlug } = useParams();
  const category = categoryById[categorySlug];
  const sub = category?.subcategories.find((s) => s.id === subSlug);
  usePageTitle(sub?.name ?? 'Subcategory');

  if (!sub) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="category" title="Subcategory not found" action={<Button to={category ? `/category/${category.id}` : '/shop'}>Back to {category?.name ?? 'shop'}</Button>} />
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading crumbs={[{ label: 'Home', to: '/' }, { label: category.name, to: `/category/${category.id}` }, { label: sub.name }]} title={sub.name}>
        Hand-picked {sub.name.toLowerCase()} in {category.name}
      </PageHeading>
      <div className="flex gap-sm overflow-x-auto scrollbar-none mb-xl -mx-lg px-lg sm:mx-0 sm:px-0">
        {category.subcategories.map((s) => (
          <Link key={s.id} to={`/category/${category.id}/${s.id}`} className={cx('shrink-0 rounded-full px-lg py-xs font-label text-label transition-colors duration-state-change', s.id === sub.id ? 'bg-primary text-on-primary' : 'bg-muted text-on-muted hover:bg-border')}>
            {s.name}
          </Link>
        ))}
      </div>
      <CatalogView fixed={{ category: category.id, subcategory: sub.id }} showFilters={false} />
    </main>
  );
}
