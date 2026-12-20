import PropTypes from 'prop-types';
import Button from './Button';
import EmptyState from './EmptyState';
import Skeleton from './Skeleton';

/**
 * Shows the loading, error (with a Try again button) and loaded states of a `useAsync` query.
 * The children are a function that receives the loaded data.
 */
export default function AsyncState({ query, rows = 3, children }) {
  if (query.error) {
    return (
      <EmptyState icon="cloud_off" title="We could not load this" action={<Button onClick={query.reload}>Try again</Button>}>
        {query.error.message}
      </EmptyState>
    );
  }
  if (query.loading && query.data === undefined) {
    return (
      <div className="space-y-md" aria-busy="true" aria-label="Loading">
        {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}
      </div>
    );
  }
  return children(query.data);
}

AsyncState.propTypes = {
  query: PropTypes.shape({ data: PropTypes.any, loading: PropTypes.bool, error: PropTypes.any, reload: PropTypes.func }).isRequired,
  rows: PropTypes.number,
  children: PropTypes.func.isRequired,
};
