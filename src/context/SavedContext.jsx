import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import useLocalStorage from '../hooks/useLocalStorage';
import { shopApi } from '../services/shopApi';
import { rememberProducts } from '../services/catalogueCache';
import { navigateTo } from '../services/navigator';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

/**
 * Wishlist (saved products) and the product compare list.
 *
 * The wishlist belongs to a signed-in customer and lives on the server (GET/PUT/DELETE /wishlist).
 * A signed-out visitor has no wishlist: nothing is read from browser storage for the badge or
 * the saved hearts, and tapping a heart asks them to sign in. The compare list (not account data)
 * stays in the browser.
 */
const SavedContext = createContext(null);

// Earlier builds kept the wishlist in the browser under these keys. Drop those copies.
try {
  window.localStorage.removeItem('mf.wishlist');
  window.localStorage.removeItem('mf.saved');
} catch {
  /* storage blocked: nothing to clean up */
}

export const MAX_COMPARE = 4;

export function SavedProvider({ children }) {
  const { user, ready } = useAuth();
  const { toast } = useToast();
  const customerId = user?.roles?.includes('CUSTOMER') ? user.id : null;
  const [compare, setCompare] = useLocalStorage('mf.compare', []);
  const [wish, setWish] = useState({ ids: [], items: [], count: 0, loaded: false, loading: false, error: '' });
  const idsRef = useRef([]);
  idsRef.current = wish.ids;

  const apply = useCallback((res) => {
    rememberProducts(res.items.map((i) => i.product).filter(Boolean));
    setWish({ ids: res.ids, items: res.items, count: res.count, loaded: true, loading: false, error: '' });
  }, []);

  const reload = useCallback(async () => {
    if (!customerId) return;
    setWish((w) => ({ ...w, loading: true }));
    try {
      apply(await shopApi.wishlist());
    } catch (err) {
      setWish((w) => ({ ...w, loading: false, loaded: true, error: err.message }));
    }
  }, [customerId, apply]);

  useEffect(() => {
    if (!ready) return;
    if (!customerId) {
      setWish({ ids: [], items: [], count: 0, loaded: true, loading: false, error: '' });
      return;
    }
    reload();
  }, [ready, customerId, reload]);

  const toggleWishlist = useCallback(
    async (id) => {
      if (!customerId) {
        toast('Sign in to save products to your wishlist.', {
          tone: 'info',
          action: { label: 'Sign in', onClick: () => navigateTo('/login', { state: { from: window.location.pathname } }) },
        });
        return;
      }
      const has = idsRef.current.includes(id);
      // Update the heart straight away; the server answer replaces it.
      setWish((w) => ({ ...w, ids: has ? w.ids.filter((x) => x !== id) : [...w.ids, id], count: w.count + (has ? -1 : 1) }));
      try {
        apply(has ? await shopApi.unsaveProduct(id) : await shopApi.saveProduct(id));
        toast(has ? 'Removed from your wishlist.' : 'Saved to your wishlist.', { tone: has ? 'info' : 'success' });
      } catch (err) {
        toast(err.message, { tone: 'error' });
        reload();
      }
    },
    [customerId, apply, reload, toast],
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
    () => ({
      wishlist: wish.ids,
      wishlistCount: wish.count,
      wishlistItems: wish.items,
      wishlistLoading: wish.loading || !wish.loaded,
      wishlistError: wish.error,
      reloadWishlist: reload,
      toggleWishlist,
      isSaved: (id) => wish.ids.includes(id),
      compare,
      toggleCompare,
      isCompared: (id) => compare.includes(id),
      clearCompare: () => setCompare([]),
    }),
    [wish, reload, toggleWishlist, compare, toggleCompare, setCompare],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

SavedProvider.propTypes = { children: PropTypes.node };

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error('useSaved must be used inside <SavedProvider>');
  return ctx;
}
