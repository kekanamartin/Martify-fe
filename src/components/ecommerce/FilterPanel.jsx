import { memo } from 'react';
import PropTypes from 'prop-types';
import Checkbox from '../ui/Checkbox';
import { PRICE_BANDS } from '../../hooks/useCatalogFilters';
import { categories } from '../../data/mockCategories';

/**
 * Catalogue filters (category, fulfilment, price, rating) from the Stitch shop sidebar.
 * Shown as a sticky card on desktop and inside a drawer on phones.
 */
function FilterPanel({ filters, update, counts, hideCategory = false }) {
  const section = 'border-t border-border pt-lg first:border-0 first:pt-0';
  const heading = 'font-navigation text-navigation text-on-surface mb-sm';
  return (
    <div className="flex flex-col gap-lg">
      {!hideCategory && (
        <fieldset className={section}>
          <legend className={heading}>Category</legend>
          <Checkbox type="radio" name="category" label="All categories" checked={!filters.category} onChange={() => update({ category: '', sub: '' })} />
          {categories
            .filter((c) => counts[c.id])
            .map((c) => (
              <Checkbox key={c.id} type="radio" name="category" label={c.name} meta={counts[c.id]} checked={filters.category === c.id} onChange={() => update({ category: c.id, sub: '' })} />
            ))}
        </fieldset>
      )}

      <fieldset className={section}>
        <legend className={heading}>Fulfilment</legend>
        <Checkbox label="Retail Point collection" description="Parcels up to 20 kg" checked={filters.retailPointOnly} onChange={(e) => update({ rp: e.target.checked })} />
        <Checkbox label="On sale" checked={filters.onSale} onChange={(e) => update({ sale: e.target.checked })} />
      </fieldset>

      <fieldset className={section}>
        <legend className={heading}>Price range</legend>
        <Checkbox type="radio" name="price" label="Any price" checked={!filters.price} onChange={() => update({ price: '' })} />
        {PRICE_BANDS.map((b) => (
          <Checkbox key={b.value} type="radio" name="price" label={b.label} checked={filters.price === b.value} onChange={() => update({ price: b.value })} />
        ))}
      </fieldset>

      <fieldset className={section}>
        <legend className={heading}>Customer rating</legend>
        {[4.5, 4].map((r) => (
          <Checkbox key={r} type="radio" name="rating" label={`${r.toFixed(1)} stars & up`} checked={filters.minRating === r} onChange={() => update({ rating: r })} />
        ))}
        <Checkbox type="radio" name="rating" label="Any rating" checked={!filters.minRating} onChange={() => update({ rating: '' })} />
      </fieldset>
    </div>
  );
}

FilterPanel.propTypes = {
  filters: PropTypes.object.isRequired,
  update: PropTypes.func.isRequired,
  counts: PropTypes.objectOf(PropTypes.number).isRequired,
  hideCategory: PropTypes.bool,
};

export default memo(FilterPanel);
