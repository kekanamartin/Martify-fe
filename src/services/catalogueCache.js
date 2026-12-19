/**
 * Client-side cache of products and vendors seen from the API. Older components
 * (cart, compare, wishlist, product cards) look products and vendors up by id in the
 * shared `productById` / `vendorById` maps; every API response is registered here so
 * those lookups return live data. When the API is online the bundled sample
 * catalogue is cleared first, so no sample product is ever shown next to real ones.
 */
import { useEffect, useState } from 'react';
import { products, productById } from '../data/mockProducts';
import { vendors, vendorById } from '../data/mockVendors';
import { http } from './http';

export function resetCatalogueCache() {
  products.splice(0, products.length);
  for (const k of Object.keys(productById)) delete productById[k];
  vendors.splice(0, vendors.length);
  for (const k of Object.keys(vendorById)) delete vendorById[k];
}

export function rememberVendors(list = []) {
  for (const v of list) {
    if (!v?.id) continue;
    const merged = { ...vendorById[v.id], ...v };
    vendorById[v.id] = merged;
    const i = vendors.findIndex((x) => x.id === v.id);
    if (i >= 0) vendors[i] = merged;
    else vendors.push(merged);
  }
  return list;
}

export function rememberProducts(list = []) {
  for (const p of list) {
    if (!p?.id) continue;
    const merged = { ...productById[p.id], ...p, variants: p.variants ?? productById[p.id]?.variants ?? [] };
    productById[p.id] = merged;
    const i = products.findIndex((x) => x.id === p.id);
    if (i >= 0) products[i] = merged;
    else products.push(merged);
    if (!vendorById[p.vendorId]) {
      rememberVendors([{ id: p.vendorId, name: p.vendorName, vatRegistered: p.vatApplicable, fulfilment: p.fulfilment, rating: 0, reviewCount: 0 }]);
    }
  }
  return list;
}

/** Loads any of these product ids that are not cached yet. */
export async function ensureProducts(ids = []) {
  const missing = [...new Set(ids)].filter((id) => id && !productById[id]);
  if (!missing.length) return;
  const res = await http.get('/products', { ids: missing.join(','), pageSize: 48 });
  rememberProducts(res.items);
}

/** Re-renders the caller once the given product ids are in the cache. */
export function useEnsureProducts(ids) {
  const key = [...new Set(ids)].sort().join(',');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    ensureProducts(key.split(','))
      .then(() => alive && setTick((t) => t + 1))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);
  return tick;
}
