import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import PageHeading from '../../components/ecommerce/PageHeading';
import Button from '../../components/ui/Button';
import { useSaved } from '../../context/SavedContext';

/** Up to six categories (and subcategories) that appear in the current results, most common first. */
function relatedFrom(items = []) {
  const seen = new Map();
  for (const p of items) {
    const entries = [];
    if (p.categoryId) entries.push({ key: p.categoryId, label: p.categoryName, to: `/category/${p.categoryId}` });
    if (p.categoryId && p.subcategoryId) entries.push({ key: `${p.categoryId}/${p.subcategoryId}`, label: p.subcategoryName, to: `/category/${p.categoryId}/${p.subcategoryId}` });
    for (const e of entries) {
      if (!e.label) continue;
      const prev = seen.get(e.key);
      seen.set(e.key, { ...e, count: (prev?.count ?? 0) + 1 });
    }
  }
  return [...seen.values()].sort((a, b) => b.count - a.count).slice(0, 6);
}

/** Search results (Stitch "Search Results"): summary, related categories from the real results, compare shortcut. */
export default function SearchResultsPage() {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const { compare } = useSaved();
  const [related, setRelated] = useState([]);
  usePageTitle(q ? `Results for “${q}”` : 'Search');
  const onData = useCallback((data) => setRelated(q ? relatedFrom(data?.items) : []), [q]);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}
        title={q ? <>Results for “{q}”</> : 'Search Martify'}
        actions={compare.length > 0 && <Button variant="secondary" size="sm" icon="compare_arrows" to="/compare">Compare selected ({compare.length})</Button>}
      >
        {related.length > 0 && (
          <span className="flex flex-wrap items-center gap-sm mt-sm">
            <span>Related categories:</span>
            {related.map((r) => (
              <Link key={r.key} to={r.to} className="rounded-full bg-muted text-on-muted px-md py-xs font-label text-label hover:bg-border">{r.label}</Link>
            ))}
          </span>
        )}
      </PageHeading>
      <CatalogView emptyTitle={q ? `Nothing found for “${q}”` : 'Type something to search'} onData={onData} />
    </main>
  );
}
