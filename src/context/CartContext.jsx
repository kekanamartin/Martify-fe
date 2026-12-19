import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import useLocalStorage from '../hooks/useLocalStorage';
import { computeTotals } from '../services/pricing';
import { productById } from '../data/mockProducts';
import { useEnsureProducts } from '../services/catalogueCache';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const lineKey = (productId, variant) => `${productId}::${variant ?? ''}`;

/**
 * Cart state: lines, coupon, fulfilment method and the cart drawer.
 * Saved to localStorage so a refresh keeps the cart.
 * TODO: Sync with the server cart (POST /cart/items) once the API exists.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useLocalStorage('mf.cart', []);
  // Load live product data for lines saved in an earlier visit.
  const loaded = useEnsureProducts(lines.map((l) => l.productId));
  const [coupon, setCoupon] = useLocalStorage('mf.coupon', null);
  const [method, setMethod] = useLocalStorage('mf.method', 'retail-point');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pulse, setPulse] = useState(0);
  const { toast } = useToast();

  const addItem = useCallback(
    (productId, { variant, qty = 1, openDrawer = true } = {}) => {
      const product = productById[productId];
      if (!product) return;
      const chosen = variant ?? product.variants[0]?.options[0];
      setLines((current) => {
        const key = lineKey(productId, chosen);
        const existing = current.find((l) => l.key === key);
        const max = product.stock;
        if (existing) {
          return current.map((l) => (l.key === key ? { ...l, qty: Math.min(max, l.qty + qty) } : l));
        }
        return [...current, { key, productId, variant: chosen, qty: Math.min(max, qty) }];
      });
      setPulse((n) => n + 1);
      if (openDrawer) setDrawerOpen(true);
      else toast(`Added “${product.name}” to your cart.`, { action: { label: 'View cart', onClick: () => setDrawerOpen(true) } });
    },
    [setLines, toast],
  );

  const updateQty = useCallback(
    (key, qty) => {
      setLines((current) =>
        current
          .map((l) => (l.key === key ? { ...l, qty: Math.max(0, Math.min(productById[l.productId]?.stock ?? 99, qty)) } : l))
          .filter((l) => l.qty > 0),
      );
    },
    [setLines],
  );

  const removeItem = useCallback(
    (key) => {
      const removed = lines.find((l) => l.key === key);
      if (!removed) return;
      setLines((current) => current.filter((l) => l.key !== key));
      toast('Item removed from your cart.', {
        tone: 'info',
        action: { label: 'Undo', onClick: () => setLines((c) => (c.some((l) => l.key === removed.key) ? c : [...c, removed])) },
      });
    },
    [lines, setLines, toast],
  );

  const clear = useCallback(() => {
    setLines([]);
    setCoupon(null);
  }, [setLines, setCoupon]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const totals = useMemo(() => computeTotals(lines, { method, coupon }), [lines, method, coupon, loaded]);

  const value = useMemo(
    () => ({ lines, totals, coupon, setCoupon, method, setMethod, addItem, updateQty, removeItem, clear, drawerOpen, setDrawerOpen, pulse }),
    [lines, totals, coupon, setCoupon, method, setMethod, addItem, updateQty, removeItem, clear, drawerOpen, pulse],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

CartProvider.propTypes = { children: PropTypes.node };

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
