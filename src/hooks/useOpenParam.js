import { useSearchParams } from 'react-router-dom';

/** Keeps the open detail drawer in the URL (?open=ID) so it can be linked and survives reloads. */
export default function useOpenParam(key = 'open') {
  const [params, setParams] = useSearchParams();
  const value = params.get(key);
  const set = (id) => setParams((p) => {
    const next = new URLSearchParams(p);
    if (id) next.set(key, id);
    else next.delete(key);
    return next;
  }, { replace: true });
  return [value, set];
}
