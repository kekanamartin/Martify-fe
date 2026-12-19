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
import { products } from '../data/mockProducts';
import { vendorById } from '../data/mockVendors';
import { http } from './http';
import { rememberProducts, rememberVendors } from './catalogueCache';
import { settings } from '../data/mockSettings';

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
