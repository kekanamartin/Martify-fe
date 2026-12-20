import { useState } from 'react';
import useAsync from './useAsync';

/**
 * A server-paged list: `fn(params)` gets `{ ...filters, page, pageSize }`. Changing the filters goes
 * back to page 1. Use with <ServerTable query={query} onPage={setPage} />.
 */
export default function usePaged(fn, filters = {}, pageSize = 20) {
  const key = JSON.stringify(filters);
  const [state, setState] = useState({ key, page: 1 });
  const page = state.key === key ? state.page : 1;
  const query = useAsync(() => fn({ ...filters, page, pageSize }), [key, page, pageSize]);
  return { query, page, setPage: (p) => setState({ key, page: p }) };
}
