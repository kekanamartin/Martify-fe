import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import ProductGrid from './ProductGrid';
import FilterPanel from './FilterPanel';
import Drawer from '../ui/Drawer';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';
import useAsync from '../../hooks/useAsync';
import useCatalogFilters, { PRICE_BANDS } from '../../hooks/useCatalogFilters';
import { getProducts, SORT_OPTIONS } from '../../services/apiStubs';
import { categories, categoryById } from '../../data/mockCategories';

const PAGE_SIZE = 12;

/**
 * Filterable, sortable, paginated product listing shared by Shop, Category,
 * Subcategory, Search and the collection pages. Filters live in the URL.
 *
 * @param {Object} props
 * @param {Object} [props.fixed] Filters the page fixes (category, collection, vendor...)
 * @param {boolean} [props.showFilters=true] Show the filter sidebar
 * @param {React.ReactNode} [props.toolbarStart] Extra content left of the sort control
 * @param {Function} [props.onData] Called with each loaded result page (used by Search for related categories)
 */
export default function CatalogView({ fixed, showFilters = true, toolbarStart, emptyTitle = 'No products match these filters', cols, onData }) {
  const { filters, update, clear } = useCatalogFilters(fixed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { q, category, subcategory, collection, vendor, minPrice, maxPrice, minRating, retailPointOnly, onSale, sort, page } = filters;

  const { data, loading } = useAsync(
    () => getProducts({ q, category, subcategory, collection, vendor, minPrice, maxPrice, minRating, retailPointOnly, onSale, sort, page, pageSize: PAGE_SIZE }),
    [q, category, subcategory, collection, vendor, minPrice, maxPrice, minRating, retailPointOnly, onSale, sort, page],
  );

  useEffect(() => {
    if (!loading && onData) onData(data ?? null);
  }, [data, loading, onData]);

  // Live product counts per category (from GET /categories).
  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.productCount ?? 0])), []);

  const chips = [
    !fixed?.category && category && { key: 'category', label: categoryById[category]?.name, clear: { category: '', sub: '' } },
    filters.price && { key: 'price', label: PRICE_BANDS.find((b) => b.value === filters.price)?.label, clear: { price: '' } },
    minRating && { key: 'rating', label: `${minRating}+ stars`, clear: { rating: '' } },
    retailPointOnly && { key: 'rp', label: 'Retail Point collection', clear: { rp: '' } },
    onSale && { key: 'sale', label: 'On sale', clear: { sale: '' } },
  ].filter(Boolean);

  const total = data?.total ?? 0;
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(total, page * PAGE_SIZE);

  const panel = <FilterPanel filters={filters} update={update} counts={counts} hideCategory={Boolean(fixed?.category)} />;

  return (
    <div className={showFilters ? 'grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start' : ''}>
      {showFilters && (
        <aside className="hidden lg:block lg:col-span-3 sticky top-[148px] bg-surface border border-border rounded-md p-xl" aria-label="Filters">
          {panel}
        </aside>
      )}

      <div className={showFilters ? 'lg:col-span-9 flex flex-col gap-xl min-w-0' : 'flex flex-col gap-xl'}>
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm min-w-0">
            {showFilters && (
              <Button variant="secondary" size="sm" icon="tune" className="lg:hidden" onClick={() => setDrawerOpen(true)}>
                Filters{chips.length ? ` (${chips.length})` : ''}
              </Button>
            )}
            {toolbarStart}
            <p className="font-body text-body-sm text-logo-slate tabular-nums" aria-live="polite">
              {loading ? 'Loading products…' : total ? `Showing ${from}–${to} of ${total}` : 'No results'}
            </p>
          </div>
          <label className="flex items-center gap-sm">
            <span className="font-label text-label text-logo-slate">Sort by</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="rounded-full border border-border bg-surface pl-lg pr-2xl py-xs font-body text-body-sm text-on-surface focus:border-primary focus:ring-0">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-sm animate-fade-in">
            {chips.map((c) => (
              <span key={c.key} className="inline-flex items-center gap-xs rounded-full bg-muted text-on-muted pl-md pr-xs py-xs font-label text-label">
                {c.label}
                <button type="button" aria-label={`Remove filter ${c.label}`} onClick={() => update(c.clear)} className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:bg-surface hover:text-primary">
                  <Icon name="close" className="text-body-sm" />
                </button>
              </span>
            ))}
            <button type="button" onClick={clear} className="font-label text-label text-primary underline decoration-dotted ml-sm">Clear all</button>
          </div>
        )}

        {!loading && total === 0 ? (
          <EmptyState icon="search_off" title={emptyTitle} action={chips.length ? <Button onClick={clear}>Clear filters</Button> : <Button to="/shop">Browse all products</Button>}>
            Try removing a filter or searching for something broader.
          </EmptyState>
        ) : (
          <ProductGrid products={data?.items ?? []} loading={loading} skeletons={showFilters ? 6 : 8} cols={cols ?? (showFilters ? 3 : 4)} />
        )}

        <Pagination page={page} pages={data?.pages ?? 1} onChange={(p) => { update({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </div>

      {showFilters && (
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title="Filters"
          side="left"
          footer={
            <div className="grid grid-cols-2 gap-sm">
              <Button variant="secondary" onClick={clear}>Clear all</Button>
              <Button onClick={() => setDrawerOpen(false)}>Show {total} results</Button>
            </div>
          }
        >
          <div className="p-xl">{panel}</div>
        </Drawer>
      )}
    </div>
  );
}

CatalogView.propTypes = {
  fixed: PropTypes.object,
  showFilters: PropTypes.bool,
  toolbarStart: PropTypes.node,
  emptyTitle: PropTypes.string,
  cols: PropTypes.oneOf([3, 4]),
  onData: PropTypes.func,
};
