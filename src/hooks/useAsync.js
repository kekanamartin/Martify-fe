import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async function (usually a stub service call) and tracks its state.
 * Re-runs when `deps` change; ignores results from stale calls.
 *
 * @template T
 * @param {() => Promise<T>} fn
 * @param {unknown[]} [deps]
 * @returns {{ data: T|undefined, loading: boolean, error: Error|null, reload: () => void }}
 */
export default function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, loading: true, error: null });
  const callId = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  const load = useCallback(() => {
    const id = ++callId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => id === callId.current && setState({ data, loading: false, error: null }))
      .catch((error) => id === callId.current && setState({ data: undefined, loading: false, error }));
  }, [run]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
