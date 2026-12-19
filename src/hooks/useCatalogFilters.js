import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Price bands shown in the filter panel (ZAR). */
export const PRICE_BANDS = [
  { value: 'under-1000', label: 'Under R1 000', min: 0, max: 999.99 },
  { value: '1000-2000', label: 'R1 000 – R2 000', min: 1000, max: 2000 },
  { value: 'over-2000', label: 'R2 000 & above', min: 2000.01, max: undefined },
];

/**
 * Catalogue filters stored in the URL (?category=&price=&rating=&rp=1&sale=1&sort=&page=),
 * so filtered pages can be shared, bookmarked and restored with the back button.
 *
 * @param {Object} [fixed] Filters fixed by the page (e.g. { category: 'electronics' })
 */
export default function useCatalogFilters(fixed = {}) {
  const [params, setParams] = useSearchParams();

  const filters = useMemo(() => {
    const band = PRICE_BANDS.find((b) => b.value === params.get('price'));
    return {
      q: params.get('q') ?? '',
      category: fixed.category ?? params.get('category') ?? '',
      subcategory: fixed.subcategory ?? params.get('sub') ?? '',
      collection: fixed.collection,
      vendor: fixed.vendor,
      price: params.get('price') ?? '',
      minPrice: band?.min,
      maxPrice: band?.max,
      minRating: Number(params.get('rating')) || 0,
      retailPointOnly: params.get('rp') === '1',
      onSale: params.get('sale') === '1',
      sort: params.get('sort') ?? fixed.sort ?? 'featured',
      page: Math.max(1, Number(params.get('page')) || 1),
    };
  }, [params, fixed.category, fixed.subcategory, fixed.collection, fixed.vendor, fixed.sort]);

  /** Sets one or more URL params; empty values are removed. Changing a filter resets the page. */
  const update = useCallback(
    (changes) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) => {
            if (v === '' || v == null || v === false || v === 0) next.delete(k);
            else next.set(k, v === true ? '1' : String(v));
          });
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: !('page' in changes) },
      );
    },
    [setParams],
  );

  const clear = useCallback(() => {
    setParams((prev) => {
      const next = new URLSearchParams();
      if (prev.get('q')) next.set('q', prev.get('q'));
      return next;
    });
  }, [setParams]);

  return { filters, update, clear };
}
