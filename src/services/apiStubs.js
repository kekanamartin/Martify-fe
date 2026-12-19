/**
 * Martify API stubs.
 *
 * Every function here returns a Promise and waits a little, like a real network
 * call, so loading states and skeletons behave realistically. Each one is marked
 * with the real endpoint it should call once the backend exists.
 *
 * Swapping in the backend: keep these function names and signatures, replace the
 * body with `http.get(...)` / `http.post(...)`, and the pages keep working.
 */
import { products, oneDayOnlyEndsAt } from '../data/mockProducts';
import { vendorById } from '../data/mockVendors';
import { http } from './http';
import { rememberProducts, rememberVendors } from './catalogueCache';
import { retailPoints } from '../data/mockRetailPoints';
import { mockOrders } from '../data/mockUser';
import { settings } from '../data/mockSettings';
import { checkCoupon, computeTotals, groupByVendor, hydrateLines } from './pricing';

import { respond, fail } from './stubClient';

// In-memory "database" for things the user creates during a session.
const db = {
  orders: [...mockOrders],
  newsletter: new Set(),
};

// ------------------------------------------------------------------ catalogue
// Live: these call the Martify API (backend/). Responses are also registered in the
// client cache so cart, compare and wishlist lookups by id see real products.

/** GET /categories (live counts; admin managed). */
export async function getCategories() {
  return (await http.get('/categories')).items;
}

/** GET /categories/:slug */
export function getCategory(id) {
  return http.get(`/categories/${encodeURIComponent(id)}`);
}

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured picks' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'rating', label: 'Top rated' },
];

/**
 * Filters the products already loaded in this browser (used only for instant,
 * approximate counts). The real search runs on the server: see getProducts.
 */
export function queryProducts(params = {}) {
  const q = (params.q ?? '').trim().toLowerCase();
  return products.filter((p) => {
    if (params.category && p.categoryId !== params.category) return false;
    if (params.subcategory && p.subcategoryId !== params.subcategory) return false;
    if (params.vendor && p.vendorId !== params.vendor) return false;
    if (q && !`${p.name} ${p.brand} ${p.vendorName}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** GET /products?{q, category, subcategory, brand, vendor, collection, minPrice, maxPrice, minRating, onSale, retailPointOnly, sort, page, pageSize} */
export async function getProducts(params = {}) {
  const { page = 1, pageSize = 12, ...rest } = params;
  const res = await http.get('/products', { ...rest, page, pageSize });
  rememberProducts(res.items);
  return res;
}

/** GET /products/:slug (with vendor, category and related products) */
export async function getProduct(id) {
  const p = await http.get(`/products/${encodeURIComponent(id)}`);
  rememberProducts([p, ...(p.related ?? [])]);
  rememberVendors([{ ...p.vendor, id: p.vendor.id }]);
  return { ...p, vendor: { ...vendorById[p.vendor.id], ...p.vendor } };
}

/** GET /products?ids= (keeps the order of the ids) */
export async function getProductsByIds(ids) {
  if (!ids?.length) return [];
  const res = await http.get('/products', { ids: ids.join(','), pageSize: 48 });
  rememberProducts(res.items);
  return ids.map((id) => res.items.find((p) => p.id === id)).filter(Boolean);
}

/** Quick suggestions for the header search box: GET /products/suggest?q= */
export async function searchSuggestions(q) {
  if (!q.trim()) return { products: [], categories: [] };
  const res = await http.get('/products/suggest', { q });
  rememberProducts(res.products);
  return res;
}

/**
 * One Day Only promotions are built in Module 2 (promotions table). Until then this
 * shows discounted products, ending at midnight.
 */
export async function getOneDayOnly() {
  const res = await getProducts({ collection: 'one-day-only', pageSize: 24 });
  return { endsAt: oneDayOnlyEndsAt(), items: res.items };
}

// --------------------------------------------------------------------- vendors

/** GET /vendors?featured= (approved vendors only) */
export async function getVendors({ featured } = {}) {
  return rememberVendors((await http.get('/vendors', { featured })).items);
}

/** GET /vendors/:slug */
export async function getVendor(id) {
  const v = await http.get(`/vendors/${encodeURIComponent(id)}`);
  rememberVendors([v]);
  rememberProducts(v.products);
  return v;
}

/** GET /home: banners, live categories, featured, new arrivals, best sellers, deals, vendors. */
export async function getHome() {
  const h = await http.get('/home');
  rememberProducts([...h.featured, ...h.newArrivals, ...h.bestSellers, ...h.deals]);
  rememberVendors(h.vendors);
  return h;
}

// ---------------------------------------------------------------- logistics

/** TODO: Replace with real API: GET /retail-points?near= */
export function getRetailPoints(query = '') {
  const q = query.trim().toLowerCase();
  const list = retailPoints.filter((r) => !q || [r.name, r.area, r.city, r.address].join(' ').toLowerCase().includes(q));
  return respond([...list].sort((a, b) => a.distanceKm - b.distanceKm));
}

/**
 * Public order tracking (no login). Needs the order number and the email or mobile used.
 * TODO: Replace with real API: POST /tracking { orderId, contact }
 */
export function trackOrder(orderId, contact) {
  const id = orderId.trim().toUpperCase().replace(/^#/, '');
  const order = db.orders.find((o) => o.id === id || o.subOrders.some((s) => s.tracking === id || s.id === id));
  if (!order || !contact.trim()) return fail('We could not find an order with those details. Check the order number and the email or mobile you used.', 404);
  return respond(order);
}

// --------------------------------------------------------------- checkout

/** TODO: Replace with real API: POST /cart/coupon */
export function applyCoupon(code, lines) {
  const result = checkCoupon(code, hydrateLines(lines));
  return result.ok ? respond(result.coupon, 250) : fail(result.reason, 422, 250);
}

/**
 * Creates one master order split into vendor sub-orders, then "redirects" to PayFast.
 * In production the order is only marked paid after the server verifies the PayFast
 * ITN (signature, source IP, amount, status); the browser return is never trusted.
 * TODO: Replace with real API: POST /orders, then redirect to the PayFast URL it returns.
 *
 * @param {Object} payload
 * @param {import('./pricing').CartLine[]} payload.lines
 * @param {'home'|'retail-point'} payload.method
 * @param {string} [payload.retailPointId]
 * @param {Object} [payload.address]
 * @param {Object|null} [payload.coupon]
 * @param {number} [payload.walletCredit]
 * @param {{ email: string, mobile: string }} payload.contact
 * @param {boolean} [payload.simulateFailure] Lets the UI demo the failed-payment path.
 */
export function placeOrder(payload) {
  const totals = computeTotals(payload.lines, { method: payload.method, coupon: payload.coupon, walletCredit: payload.walletCredit });
  if (!totals.hydrated.length) return fail('Your cart is empty.', 422);
  const id = `MTF-${Math.floor(90000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();
  const paid = !payload.simulateFailure;
  const order = {
    id,
    placedAt: now,
    status: paid ? 'Payment confirmed' : 'Payment failed',
    fulfilment: totals.method,
    retailPointId: totals.method === 'retail-point' ? payload.retailPointId : undefined,
    address: totals.method === 'home' ? payload.address : undefined,
    contact: payload.contact,
    payment: { method: 'PayFast', reference: `PF-${Date.now().toString().slice(-7)}`, status: paid ? 'Payment confirmed' : 'Payment failed' },
    totals: { subtotal: totals.subtotal, discount: totals.discount, delivery: totals.delivery, vat: totals.vat, wallet: totals.wallet, total: totals.total },
    subOrders: groupByVendor(totals.hydrated).map((g, i) => ({
      id: `${id}-${String.fromCharCode(65 + i)}`,
      vendorId: g.vendor.id,
      fulfilment: g.vendor.fulfilment,
      tracking: `MTFGP${Math.floor(7000000 + Math.random() * 999999)}`,
      status: paid ? (g.vendor.fulfilment === 'vendor' ? 'Awaiting vendor processing' : 'Payment confirmed') : 'Payment failed',
      items: g.lines.map((l) => ({ productId: l.productId, name: l.product.name, variant: l.variant, qty: l.qty, price: l.product.price })),
      history: [
        { status: 'Pending payment', at: now },
        { status: paid ? 'Payment confirmed' : 'Payment failed', at: now },
      ],
    })),
    collectionOtp: String(Math.floor(100000 + Math.random() * 900000)),
  };
  db.orders.unshift(order);
  return respond(order, 900);
}

// --------------------------------------------------------------- account

/** TODO: Replace with real API: GET /me/orders */
export function getMyOrders() {
  return respond(db.orders);
}

/** TODO: Replace with real API: GET /me/orders/:id */
export function getOrder(id) {
  const order = db.orders.find((o) => o.id === id);
  return order ? respond(order) : fail('Order not found', 404);
}

/** GET /auth/me */
export async function getCurrentUser() {
  return (await http.get('/auth/me')).user;
}

/** Sign-in lives in AuthContext (POST /auth/login, then /auth/login/2fa for staff). */
export function login(credentials) {
  return http.post('/auth/login', credentials);
}

/** POST /auth/register (Terms acceptance required; an email code is sent). */
export function register(data) {
  return http.post('/auth/register', data);
}

/** POST /auth/otp/send { channel: 'email' | 'mobile' }. Mobile codes are also emailed until SMS is live. */
export function sendOtp(channel) {
  return http.post('/auth/otp/send', { channel });
}

/** POST /auth/otp/verify { channel, code } */
export function verifyOtp(code, channel = 'email') {
  return http.post('/auth/otp/verify', { channel, code });
}

/** POST /auth/password/forgot (same answer whether or not the email has an account). */
export function requestPasswordReset(email) {
  return http.post('/auth/password/forgot', { email });
}

/** POST /auth/password/reset { email, code, password } */
export function resetPassword(email, code, password) {
  return http.post('/auth/password/reset', { email, code, password });
}

/** POST /newsletter (records explicit marketing consent with its time). */
export function subscribeNewsletter(email, marketingConsent = true) {
  return http.post('/newsletter', { email, marketingConsent, source: 'footer' });
}

/** POST /contact */
export function sendContactMessage(message) {
  return http.post('/contact', message);
}

export { settings };
