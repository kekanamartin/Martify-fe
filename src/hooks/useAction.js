import { useCallback, useState } from 'react';
import { useToast } from '../context/ToastContext';

/**
 * Runs an async action with a busy key, a success toast and an error toast.
 * Returns [run, busyKey]; run(key, fn, successMessage) resolves to the result or null.
 */
export default function useAction() {
  const { toast } = useToast();
  const [busy, setBusy] = useState(null);
  const run = useCallback(async (key, fn, success) => {
    setBusy(key);
    try {
      const out = await fn();
      if (success) toast(typeof success === 'function' ? success(out) : success);
      return out ?? true;
    } catch (err) {
      toast(err.message, { tone: 'error' });
      return null;
    } finally {
      setBusy(null);
    }
  }, [toast]);
  return [run, busy];
}
