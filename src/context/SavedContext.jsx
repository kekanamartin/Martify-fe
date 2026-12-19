import { createContext, useCallback, useContext, useMemo } from 'react';
import PropTypes from 'prop-types';
import useLocalStorage from '../hooks/useLocalStorage';
import { useToast } from './ToastContext';

/**
 * Wishlist (saved products) and product comparison lists.
 * TODO: Persist the wishlist server-side for signed-in customers (POST /me/wishlist).
 */
const SavedContext = createContext(null);

export const MAX_COMPARE = 4;

export function SavedProvider({ children }) {
  const [wishlist, setWishlist] = useLocalStorage('mf.wishlist', ['architectural-led-desk-lamp', 'full-grain-market-tote']);
  const [compare, setCompare] = useLocalStorage('mf.compare', []);
  const { toast } = useToast();

  const toggleWishlist = useCallback(
    (id) => {
      const has = wishlist.includes(id);
      setWishlist(has ? wishlist.filter((x) => x !== id) : [...wishlist, id]);
      toast(has ? 'Removed from your wishlist.' : 'Saved to your wishlist.', { tone: has ? 'info' : 'success' });
    },
    [wishlist, setWishlist, toast],
  );

  const toggleCompare = useCallback(
    (id) => {
      if (compare.includes(id)) {
        setCompare(compare.filter((x) => x !== id));
        return;
      }
      if (compare.length >= MAX_COMPARE) {
        toast(`You can compare up to ${MAX_COMPARE} products.`, { tone: 'error' });
        return;
      }
      setCompare([...compare, id]);
      toast('Added to compare.');
    },
    [compare, setCompare, toast],
  );

  const value = useMemo(
    () => ({ wishlist, toggleWishlist, isSaved: (id) => wishlist.includes(id), compare, toggleCompare, isCompared: (id) => compare.includes(id), clearCompare: () => setCompare([]) }),
    [wishlist, toggleWishlist, compare, toggleCompare, setCompare],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

SavedProvider.propTypes = { children: PropTypes.node };

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error('useSaved must be used inside <SavedProvider>');
  return ctx;
}
