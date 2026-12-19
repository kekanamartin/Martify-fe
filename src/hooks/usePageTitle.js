import { useEffect } from 'react';

/**
 * Sets the browser tab title for the current page.
 * @param {string} title Page name, e.g. "Cart". "| Martify" is appended.
 */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Martify Online Store` : 'Martify Online Store';
  }, [title]);
}
