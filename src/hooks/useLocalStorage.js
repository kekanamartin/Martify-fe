import { useEffect, useState } from 'react';

/**
 * useState that is saved to localStorage, so the cart and wishlist survive a refresh.
 * TODO: Replace with server-side cart/wishlist once the API exists.
 * @template T
 * @param {string} key
 * @param {T} initial
 */
export default function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [key, value]);

  return [value, setValue];
}
