import { useSyncExternalStore } from 'react';

/**
 * Subscribes to a CSS media query.
 * @param {string} query e.g. "(min-width: 1024px)"
 * @returns {boolean}
 */
export default function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True at Tailwind's `lg` breakpoint and up. */
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');

/** True when the user asked the OS to reduce motion. */
export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
