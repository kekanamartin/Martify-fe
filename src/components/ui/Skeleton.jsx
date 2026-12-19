import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** Shimmering placeholder block. Size it with className (e.g. "h-4 w-1/2"). */
export default function Skeleton({ className }) {
  return <div aria-hidden="true" className={cx('skeleton', className)} />;
}

Skeleton.propTypes = { className: PropTypes.string };

/** Placeholder shaped like a product card. */
export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col bg-surface border border-border rounded-md p-lg" aria-hidden="true">
      <Skeleton className="w-full aspect-square rounded-md mb-md" />
      <Skeleton className="h-3 w-1/3 mb-sm" />
      <Skeleton className="h-5 w-4/5 mb-sm" />
      <Skeleton className="h-4 w-1/4 mb-lg" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-8 w-24 rounded-xl" />
      </div>
    </div>
  );
}
