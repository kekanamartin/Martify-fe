import Skeleton from '../ui/Skeleton';

/** Fallback shown while a lazily loaded page downloads. */
export default function PageLoader() {
  return (
    <div className="max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl" role="status" aria-label="Loading page">
      <Skeleton className="h-9 w-64 mb-md" />
      <Skeleton className="h-4 w-96 max-w-full mb-2xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xl">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-56" />
        ))}
      </div>
    </div>
  );
}
