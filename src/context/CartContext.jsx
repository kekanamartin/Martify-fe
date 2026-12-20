import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { shopApi } from '../services/shopApi';
import { navigateTo } from '../services/navigator';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const GUEST_KEY = 'mf.cart';
const SEEN_KEY = 'mf.cart.seen';
const METHOD_KEY = 'mf.method';
const COUPON_KEY = 'mf.coupon';

export const EMPTY_TOTALS = {
  deliveryMethod: 'HOME_DELIVERY',
  items: [],
  parcels: [],
  subtotal: 0,
  promoSavings: 0,
  discount: 0,
  deliveryFee: 0,
  vatIncluded: 0,
  total: 0,
  totalWeightKg: 0,
  freeDelivery: false,
  freeDeliveryThreshold: 0,
  amountToFreeDelivery: 0,
  deliveryOptions: { homeDelivery: { available: true, fee: 0 }, retailPoint: { available: true, fee: 0, maxParcelKg: 20 } },
  coupon: null,
  problems: [],
  canCheckout: false,
};

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the cart then lasts for this tab only */
  }
}

/** Guest cart saved in the browser: [{ productId, variantId, quantity }]. Older formats are dropped. */
function readGuestItems() {
  const raw = readJson(GUEST_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((l) => l && typeof l.productId === 'string' && Number.isInteger(l.quantity) && l.quantity > 0).map((l) => ({ productId: l.productId, variantId: l.variantId ?? null, quantity: l.quantity }));
}

function readMethod() {
  const v = readJson(METHOD_KEY, 'HOME_DELIVERY');
  return v === 'RETAIL_POINT' ? 'RETAIL_POINT' : 'HOME_DELIVERY';
}

const sameLine = (a, b) => a.productId === b.productId && (a.variantId ?? null) === (b.variantId ?? null);
const countOf = (items) => items.reduce((n, l) => n + l.quantity, 0);

/**
 * Cart state. A signed-in customer's cart lives on the server (every change is an API call and
 * the server sends back the totals). A guest's lines are kept in the browser and priced by the
 * server through POST /cart/preview. At sign-in the guest lines are merged into the account cart.
 */
export function CartProvider({ children }) {
  const { user, ready } = useAuth();
  const { toast } = useToast();
  const isCustomer = Boolean(user?.roles?.includes('CUSTOMER'));
  const customerId = isCustomer ? user.id : null;

  const [guestItems, setGuestItems] = useState(readGuestItems);
  const [totals, setTotals] = useState(EMPTY_TOTALS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [method, setMethodState] = useState(readMethod);
  const [couponCode, setCouponCode] = useState(() => readJson(COUPON_KEY, null));
  const [priceChanges, setPriceChanges] = useState({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pulse, setPulse] = useState(0);

  const seq = useRef(0);
  const guestRef = useRef(guestItems);
  guestRef.current = guestItems;
  const methodRef = useRef(method);
  methodRef.current = method;
  const couponRef = useRef(couponCode);
  couponRef.current = couponCode;

  const saveGuest = useCallback((items) => {
    guestRef.current = items;
    setGuestItems(items);
    writeJson(GUEST_KEY, items);
  }, []);

  /** Loads the current totals from the server for whoever is shopping. */
  const refresh = useCallback(async () => {
    if (!ready) return null;
    const mine = ++seq.current;
    setLoading(true);
    try {
      let next;
      if (customerId) next = await shopApi.cart({ deliveryMethod: methodRef.current, coupon: couponRef.current });
      else if (guestRef.current.length === 0) next = { ...EMPTY_TOTALS, deliveryMethod: methodRef.current };
      else next = await shopApi.previewCart(guestRef.current, methodRef.current);
      if (mine !== seq.current) return null;
      // Price changes since the shopper last saw this cart (kept in the browser).
      const seen = readJson(SEEN_KEY, {});
      const fresh = {};
      for (const it of next.items) {
        if (typeof seen[it.key] === 'number' && Math.abs(seen[it.key] - it.unitPrice) > 0.004) fresh[it.key] = { from: seen[it.key], to: it.unitPrice };
        seen[it.key] = it.unitPrice;
      }
      writeJson(SEEN_KEY, Object.keys(seen).length ? Object.fromEntries(next.items.map((it) => [it.key, it.unitPrice])) : null);
      setPriceChanges((prev) => {
        const keep = Object.fromEntries(Object.entries(prev).filter(([k]) => next.items.some((it) => it.key === k)));
        return { ...keep, ...fresh };
      });
      setTotals(next);
      setError('');
      // A coupon the server no longer accepts is dropped, with a message.
      if (customerId && couponRef.current && next.coupon && !next.coupon.valid) {
        toast(next.coupon.message ?? 'Your coupon can no longer be used.', { tone: 'error' });
        setCouponCode(null);
        writeJson(COUPON_KEY, null);
        couponRef.current = null;
      }
      return next;
    } catch (err) {
      if (mine === seq.current) setError(err.message || 'We could not load your cart.');
      return null;
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [ready, customerId, toast]);

  // Load on start, and whenever the shopper, delivery method or coupon changes.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      if (customerId && guestRef.current.length > 0) {
        // Sign-in: merge the browser cart into the account cart, then clear the browser copy.
        try {
          const merged = await shopApi.mergeCart(guestRef.current);
          if (cancelled) return;
          saveGuest([]);
          if (merged.skipped?.length) toast('Some items from your earlier cart are no longer available.', { tone: 'info' });
        } catch {
          /* keep the guest lines and try again next time */
        }
      }
      if (!cancelled) refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, customerId, method, couponCode, refresh, saveGuest, toast]);

  const setMethod = useCallback((m) => {
    const next = m === 'RETAIL_POINT' ? 'RETAIL_POINT' : 'HOME_DELIVERY';
    methodRef.current = next;
    setMethodState(next);
    writeJson(METHOD_KEY, next);
  }, []);

  const bump = useCallback((openDrawer) => {
    setPulse((n) => n + 1);
    if (openDrawer) setDrawerOpen(true);
  }, []);

  /** Adds a product. `variantId` is required for products with options. Returns true when added. */
  const addItem = useCallback(
    async (productId, { variantId = null, qty = 1, openDrawer = true, name } = {}) => {
      try {
        if (customerId) {
          await shopApi.addToCart({ productId, variantId, quantity: qty });
          await refresh();
        } else {
          const current = guestRef.current;
          const line = { productId, variantId, quantity: qty };
          const found = current.find((l) => sameLine(l, line));
          saveGuest(found ? current.map((l) => (l === found ? { ...l, quantity: Math.min(99, l.quantity + qty) } : l)) : [...current, line]);
          await refresh();
        }
        bump(openDrawer);
        if (!openDrawer) toast(`Added ${name ? `“${name}” ` : ''}to your cart.`, { action: { label: 'View cart', onClick: () => setDrawerOpen(true) } });
        return true;
      } catch (err) {
        if (err.fields?.variantId) {
          toast('Choose an option for this product first.', {
            tone: 'info',
            action: { label: 'Choose option', onClick: () => navigateTo(`/product/${productId}`) },
          });
        } else {
          toast(err.message, { tone: 'error' });
        }
        return false;
      }
    },
    [customerId, refresh, saveGuest, bump, toast],
  );

  const findLine = (key) => totals.items.find((l) => l.key === key);

  const updateQty = useCallback(
    async (key, quantity) => {
      const line = totals.items.find((l) => l.key === key);
      if (!line) return;
      try {
        if (customerId) {
          await shopApi.setCartQty(line.id, quantity);
        } else {
          const target = { productId: line.productId, variantId: line.variantId ?? null };
          saveGuest(guestRef.current.flatMap((l) => (sameLine(l, target) ? (quantity > 0 ? [{ ...l, quantity }] : []) : [l])));
        }
        await refresh();
      } catch (err) {
        toast(err.message, { tone: 'error' });
        refresh();
      }
    },
    [customerId, totals.items, refresh, saveGuest, toast],
  );

  /** Changes the option (variant) of a line, for example when a product was added without choosing a colour. */
  const changeOption = useCallback(
    async (key, variantId) => {
      const line = totals.items.find((l) => l.key === key);
      if (!line) return;
      try {
        if (customerId) {
          await shopApi.setCartOption(line.id, variantId);
        } else {
          const from = { productId: line.productId, variantId: line.variantId ?? null };
          const to = { productId: line.productId, variantId };
          const current = guestRef.current;
          const mine = current.find((l) => sameLine(l, from));
          const other = current.find((l) => sameLine(l, to));
          const merged = { ...to, quantity: Math.min(99, (mine?.quantity ?? line.quantity) + (other?.quantity ?? 0)) };
          saveGuest([...current.filter((l) => !sameLine(l, from) && !sameLine(l, to)), merged]);
        }
        await refresh();
      } catch (err) {
        toast(err.message, { tone: 'error' });
        refresh();
      }
    },
    [customerId, totals.items, refresh, saveGuest, toast],
  );

  const removeItem = useCallback(
    async (key) => {
      const line = findLine(key);
      if (!line) return;
      try {
        if (customerId) await shopApi.removeCartLine(line.id);
        else saveGuest(guestRef.current.filter((l) => !sameLine(l, { productId: line.productId, variantId: line.variantId ?? null })));
        await refresh();
        toast('Item removed from your cart.', {
          tone: 'info',
          action: { label: 'Undo', onClick: () => addItem(line.productId, { variantId: line.variantId ?? null, qty: line.quantity, openDrawer: false }) },
        });
      } catch (err) {
        toast(err.message, { tone: 'error' });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customerId, totals.items, refresh, saveGuest, addItem, toast],
  );

  const clear = useCallback(async () => {
    try {
      if (customerId) await shopApi.clearCart();
      saveGuest([]);
      setCouponCode(null);
      writeJson(COUPON_KEY, null);
      couponRef.current = null;
      await refresh();
    } catch (err) {
      toast(err.message, { tone: 'error' });
    }
  }, [customerId, refresh, saveGuest, toast]);

  /** Checks a coupon code with the server. Throws an Error with the reason when it is not valid. */
  const applyCoupon = useCallback(
    async (code) => {
      if (!customerId) throw new Error('Sign in to use a coupon code.');
      const res = await shopApi.validateCoupon(code.trim(), methodRef.current);
      if (!res.valid) throw new Error(res.message ?? 'This coupon cannot be used.');
      couponRef.current = res.code;
      setCouponCode(res.code);
      writeJson(COUPON_KEY, res.code);
      return res;
    },
    [customerId],
  );

  const removeCoupon = useCallback(() => {
    couponRef.current = null;
    setCouponCode(null);
    writeJson(COUPON_KEY, null);
  }, []);

  // Signing out empties the on-screen cart and forgets the coupon.
  useEffect(() => {
    if (ready && !user) removeCoupon();
  }, [ready, user, removeCoupon]);

  const dismissPriceChange = useCallback((key) => setPriceChanges((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key))), []);

  const itemCount = customerId ? countOf(totals.items) : countOf(guestItems);

  const value = useMemo(
    () => ({
      lines: totals.items,
      totals: { ...totals, itemCount },
      itemCount,
      loading,
      error,
      isCustomer,
      method,
      setMethod,
      coupon: totals.coupon,
      couponCode,
      applyCoupon,
      removeCoupon,
      addItem,
      updateQty,
      changeOption,
      removeItem,
      clear,
      refresh,
      priceChanges,
      dismissPriceChange,
      drawerOpen,
      setDrawerOpen,
      pulse,
    }),
    [totals, itemCount, loading, error, isCustomer, method, setMethod, couponCode, applyCoupon, removeCoupon, addItem, updateQty, changeOption, removeItem, clear, refresh, priceChanges, dismissPriceChange, drawerOpen, pulse],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

CartProvider.propTypes = { children: PropTypes.node };

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
