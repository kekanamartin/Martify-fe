import PropTypes from 'prop-types';
import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { cx } from '../../utils/format';

/** Responsive product grid: 2 columns on phones, 3 on tablets, `cols` on desktop. */
export default function ProductGrid({ products, loading = false, skeletons = 8, cols = 4, className }) {
  const grid = cx('grid grid-cols-2 md:grid-cols-3 gap-md sm:gap-xl items-stretch', cols === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3', className);
  if (loading) {
    return (
      <div className={grid} aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    );
  }
  return (
    <div className={grid}>
      {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} priority={i < 4} />)}
    </div>
  );
}

ProductGrid.propTypes = {
  products: PropTypes.arrayOf(PropTypes.object),
  loading: PropTypes.bool,
  skeletons: PropTypes.number,
  cols: PropTypes.oneOf([3, 4]),
  className: PropTypes.string,
};
