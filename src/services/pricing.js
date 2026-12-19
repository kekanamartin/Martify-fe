/**
 * Pure checkout maths, shared by the cart drawer, cart page and checkout.
 * Kept free of React so it is easy to unit test and to move to the server later.
 * TODO: The server must recalculate all totals; the client figures are for display only.
 */
import { productById } from '../data/mockProducts';
import { vendorById } from '../data/mockVendors';
import { coupons, settings } from '../data/mockSettings';

/**
 * @typedef {{ key: string, productId: string, variant?: string, qty: number }} CartLine
 */

/** Joins cart lines with their product records; drops lines whose product no longer exists. */
export function hydrateLines(lines) {
  return lines
    .map((line) => ({ ...line, product: productById[line.productId] }))
    .filter((line) => line.product);
}

/** Total shipping weight in kg. */
export function totalWeight(hydrated) {
  return hydrated.reduce((sum, l) => sum + l.product.weightKg * l.qty, 0);
}

/** True when every item can go to a Retail Point (each parcel up to the weight limit). */
export function retailPointAllowed(hydrated) {
  return hydrated.every((l) => l.product.weightKg <= settings.retailPointMaxWeightKg);
}

/**
 * Delivery fee from the weight-band table.
 * @param {number} weightKg
 * @param {'home'|'retail-point'} method
 * @param {number} subtotal Free delivery applies at or above the threshold.
 * @returns {number|null} null when the method is not available for this weight.
 */
export function deliveryFee(weightKg, method, subtotal) {
  const band = settings.deliveryBands.find((b) => weightKg <= b.maxKg);
  const fee = method === 'retail-point' ? band.retailPoint : band.home;
  if (fee === null) return null;
  if (subtotal >= settings.freeDeliveryThreshold) return 0;
  return fee;
}

/**
 * Validates a coupon against the current cart.
 * @returns {{ ok: true, coupon: object } | { ok: false, reason: string }}
 */
export function checkCoupon(code, hydrated, today = new Date()) {
  const coupon = coupons.find((c) => c.code === String(code).trim().toUpperCase());
  if (!coupon) return { ok: false, reason: 'That code is not valid.' };
  if (new Date(coupon.endsAt) < today) return { ok: false, reason: 'That code has expired.' };
  const eligible = coupon.vendorId ? hydrated.filter((l) => l.product.vendorId === coupon.vendorId) : hydrated;
  const base = eligible.reduce((s, l) => s + l.product.price * l.qty, 0);
  if (!eligible.length) return { ok: false, reason: 'No items in your cart qualify for this code.' };
  if (base < coupon.minSpend) return { ok: false, reason: `Spend R${coupon.minSpend} or more to use this code.` };
  return { ok: true, coupon };
}

function couponDiscount(coupon, hydrated) {
  if (!coupon) return 0;
  const eligible = coupon.vendorId ? hydrated.filter((l) => l.product.vendorId === coupon.vendorId) : hydrated;
  const base = eligible.reduce((s, l) => s + l.product.price * l.qty, 0);
  const amount = coupon.type === 'percent' ? (base * coupon.value) / 100 : coupon.value;
  return Math.min(round2(amount), base);
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Full order totals.
 * VAT is shown only for VAT-registered vendors (Martify acts as agent, Q11/Q12).
 * Prices are VAT-inclusive, so VAT = gross × 15/115.
 *
 * @param {CartLine[]} lines
 * @param {{ method?: 'home'|'retail-point', coupon?: object|null, walletCredit?: number }} [options]
 */
export function computeTotals(lines, { method = 'retail-point', coupon = null, walletCredit = 0 } = {}) {
  const hydrated = hydrateLines(lines);
  const itemCount = hydrated.reduce((s, l) => s + l.qty, 0);
  const subtotal = round2(hydrated.reduce((s, l) => s + l.product.price * l.qty, 0));
  const savings = round2(hydrated.reduce((s, l) => s + Math.max(0, (l.product.compareAt ?? l.product.price) - l.product.price) * l.qty, 0));
  const discount = couponDiscount(coupon, hydrated);
  const weight = totalWeight(hydrated);
  const rpAllowed = retailPointAllowed(hydrated);
  const effectiveMethod = method === 'retail-point' && !rpAllowed ? 'home' : method;
  const delivery = hydrated.length ? deliveryFee(weight, effectiveMethod, subtotal - discount) ?? 0 : 0;
  const vatable = hydrated
    .filter((l) => vendorById[l.product.vendorId]?.vatRegistered)
    .reduce((s, l) => s + l.product.price * l.qty, 0);
  const vat = round2((vatable * settings.vatRate) / (1 + settings.vatRate));
  const beforeWallet = round2(subtotal - discount + delivery);
  const wallet = round2(Math.min(walletCredit, beforeWallet));
  const total = round2(beforeWallet - wallet);
  const toFreeDelivery = Math.max(0, settings.freeDeliveryThreshold - (subtotal - discount));

  return { hydrated, itemCount, subtotal, savings, discount, delivery, vat, wallet, total, weight, rpAllowed, method: effectiveMethod, toFreeDelivery };
}

/** Groups cart lines by vendor: one future sub-order per vendor. */
export function groupByVendor(hydrated) {
  const groups = new Map();
  hydrated.forEach((l) => {
    const id = l.product.vendorId;
    if (!groups.has(id)) groups.set(id, { vendor: vendorById[id], lines: [] });
    groups.get(id).lines.push(l);
  });
  return [...groups.values()];
}
