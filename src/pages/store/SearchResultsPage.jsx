import { Link, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PageHeading from '../../components/ecommerce/PageHeading';
import Button from '../../components/ui/Button';
import { useSaved } from '../../context/SavedContext';

const RELATED = ['Headphones', 'Speakers', 'Stoneware', 'Kettle', 'Tote'];

/** Search results (Stitch "Search Results"): summary, related searches, compare shortcut. */
export default function SearchResultsPage() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const { compare } = useSaved();
  usePageTitle(q ? `Results for “${q}”` : 'Search');

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}
        title={q ? <>Results for “{q}”</> : 'Search Martify'}
        actions={compare.length > 0 && <Button variant="secondary" size="sm" icon="compare_arrows" to="/compare">Compare selected ({compare.length})</Button>}
      >
        <span className="flex flex-wrap items-center gap-sm mt-sm">
          <span>Related:</span>
          {RELATED.map((r) => (
            <Link key={r} to={`/search?q=${encodeURIComponent(r)}`} className="rounded-full bg-muted text-on-muted px-md py-xs font-label text-label hover:bg-border">{r}</Link>
          ))}
        </span>
      </PageHeading>
      <CatalogView emptyTitle={q ? `Nothing found for “${q}”` : 'Type something to search'} />
    </main>
  );
}
