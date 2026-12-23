/**
 * Vendor Central API.
 *
 * Live (Module 1): dashboard counts, products, photos, stock, inventory, shipping
 * preferences, business profile, bank details, documents and the vendor application.
 * Everything is scoped by the server to the signed-in vendor's own business.
 *
 * Sample data (later modules): orders (Module 2), warehouse inbound (Module 3),
 * wallet, payouts, commission statements, returns, reviews and promotions (Modules 2 to 4).
 */
import { respond, fail } from './stubClient';
import { http } from './http';
import { productById } from '../data/mockProducts';
import { settings } from '../data/mockSettings';
import {
  COMMISSION_RATES, PAYOUT_RULES, VENDOR_ID, WAREHOUSE_FEES, commissionStatements, dailySales, inboundShipments,
  productPerformance, vendorCoupons, vendorOrders, vendorPayouts, vendorProfile, vendorPromotions, vendorReturns,
  vendorReviews, vendorWallet,
} from '../data/mockVendorPortal';

// In-memory sample data for the screens of later modules.
const db = {
  profile: structuredClone(vendorProfile),
  orders: structuredClone(vendorOrders),
  inbound: structuredClone(inboundShipments),
  returns: structuredClone(vendorReturns),
  reviews: structuredClone(vendorReviews),
  wallet: structuredClone(vendorWallet),
  payouts: structuredClone(vendorPayouts),
  promotions: structuredClone(vendorPromotions),
  coupons: structuredClone(vendorCoupons),
};

const nowIso = () => new Date().toISOString();

/** Commission (0–1) for a top-level category, from the live settings table. */
export const commissionRateFor = (categoryId) => COMMISSION_RATES[categoryId] ?? (settings.defaultCommission ?? 12) / 100;

// ------------------------------------------------------------------ dashboard

/** GET /vendor/dashboard (orders and money figures arrive with Modules 2 and 4) */
export function getVendorDashboard() {
  return http.get('/vendor/dashboard');
}

// ------------------------------------------------------------------ products

/** GET /vendor/products (own products, any status) */
export async function getVendorProducts() {
  return (await http.get('/vendor/products')).items;
}

/** GET /vendor/products/:id */
export function getVendorProduct(id) {
  return http.get(`/vendor/products/${encodeURIComponent(id)}`);
}

/** Validates a product form before it is sent. Returns an errors object. */
export function validateProduct(f) {
  const e = {};
  if (!f.name?.trim() || f.name.trim().length < 5) e.name = 'Use at least 5 characters.';
  if (!f.categoryId) e.categoryId = 'Choose a category.';
  if (!f.sku?.trim()) e.sku = 'Required.';
  else if (!/^[A-Za-z0-9._-]+$/.test(f.sku.trim())) e.sku = 'Use letters, numbers, dots, dashes or underscores.';
  if (f.barcode && !/^\d{8,14}$/.test(f.barcode)) e.barcode = 'Use 8–14 digits, or leave blank for a Martify label.';
  if (!(Number(f.price) > 0)) e.price = 'Enter a price.';
  if (f.compareAt && Number(f.compareAt) <= Number(f.price)) e.compareAt = 'Must be higher than the selling price.';
  if (!(Number(f.weightKg) > 0)) e.weightKg = 'Needed for delivery fees.';
  if (f.dimensions && !parseDimensions(f.dimensions)) e.dimensions = 'Use L × W × H in cm, e.g. 30 × 20 × 15.';
  if (!f.description?.trim() || f.description.trim().length < 30) e.description = 'Describe the product in at least 30 characters.';
  if (!f.images?.length) e.images = 'Add at least one photo.';
  return e;
}

/** "30 × 20 × 15" (or 30x20x15) → [30, 20, 15] */
export function parseDimensions(text) {
  const parts = String(text ?? '').split(/[x×*,]/i).map((x) => Number(x.replace(/cm/i, '').trim()));
  return parts.length === 3 && parts.every((n) => n > 0) ? parts : null;
}

/**
 * Sends files straight to the file store using the signed addresses the API gave (direct upload). Vercel does not accept
 * request bodies above about 4.5 MB, so photos and documents never travel through the API on a hosted site.
 */
async function putToStorage(items, files) {
  await Promise.all(
    items.map(async (item, i) => {
      let res;
      try {
        res = await fetch(item.target.url, { method: item.target.method ?? 'PUT', headers: item.target.headers, body: files[i] });
      } catch {
        throw Object.assign(new Error(`We could not send "${files[i].name}". Check your connection and try again.`), { status: 0 });
      }
      if (!res.ok) throw Object.assign(new Error(`"${files[i].name}" could not be uploaded (${res.status}). Please try again.`), { status: res.status });
    }),
  );
}

/** Asks the API for upload addresses. { direct: false } means the API takes the files itself (the local development setup). */
const presignFiles = (path, files) => http.post(path, { files: files.map((f) => ({ name: f.name, type: f.type, size: f.size })) });

/**
 * Uploads product photos (JPG, PNG or WebP up to 5 MB). Returns their public URLs.
 * Hosted site: POST /vendor/uploads/images/presign, PUT each file to its address, POST /vendor/uploads/images/finalize.
 * Local development: POST /vendor/uploads/images (multipart), as before.
 */
export async function uploadProductImages(files) {
  const list = [...files];
  const pre = await presignFiles('/vendor/uploads/images/presign', list);
  if (pre.direct) {
    await putToStorage(pre.items, list);
    const done = await http.post('/vendor/uploads/images/finalize', { uploads: pre.items.map((it, i) => ({ uploadId: it.uploadId, name: list[i].name })) });
    return done.items.map((i) => i.url);
  }
  const form = new FormData();
  list.forEach((f) => form.append('files', f));
  return (await http.upload('/vendor/uploads/images', form)).items.map((i) => i.url);
}

/**
 * Saves a product. "Submit" sends a new listing to Martify for review (when the
 * approval setting is on); edits to a live listing stay live.
 * POST /vendor/products, PUT /vendor/products/:id
 * The form's "selling price" with a higher "compare-at" price becomes price + discount price.
 */
export function saveVendorProduct(form, { publish }) {
  const selling = Number(form.price);
  const was = form.compareAt ? Number(form.compareAt) : null;
  const dims = parseDimensions(form.dimensions);
  const body = {
    name: form.name,
    brand: form.brand ?? '',
    categoryId: form.categoryId,
    subcategoryId: form.subcategoryId ?? '',
    sku: form.sku,
    barcode: form.barcode ?? '',
    description: form.description,
    price: was && was > selling ? was : selling,
    discountPrice: was && was > selling ? selling : null,
    stockQuantity: Number(form.vendorStock) || 0,
    lowStockAt: Number(form.lowStockAt) || 0,
    fulfilment: form.fulfilment,
    sizeBand: form.sizeBand,
    weightKg: Number(form.weightKg),
    lengthCm: dims?.[0] ?? null,
    widthCm: dims?.[1] ?? null,
    heightCm: dims?.[2] ?? null,
    returnEligible: form.returnable !== false,
    images: form.images ?? [],
    variants: form.variants ?? [],
    publish,
  };
  return form.id ? http.put(`/vendor/products/${encodeURIComponent(form.id)}`, body) : http.post('/vendor/products', body);
}

/** PATCH /vendor/products/:id/stock (stock at the vendor's own premises) */
export function adjustStock(id, delta, reason) {
  return http.patch(`/vendor/products/${encodeURIComponent(id)}/stock`, { delta, reason });
}

/** PATCH /vendor/products/:id/settings (fulfilment, low-stock alert) */
export function updateProductSettings(id, changes) {
  return http.patch(`/vendor/products/${encodeURIComponent(id)}/settings`, changes);
}

/** DELETE /vendor/products/:id (archives the listing) */
export function archiveProduct(id) {
  return http.delete(`/vendor/products/${encodeURIComponent(id)}`);
}

// ------------------------------------------------------------------ orders

/** Sample data until Module 2: GET /vendor/orders */
export function getVendorOrders() {
  return respond([...db.orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt)));
}

/** TODO: Replace with real API: GET /vendor/orders/:id */
export function getVendorOrder(id) {
  const o = db.orders.find((x) => x.id === id);
  return o ? respond(o) : fail('Order not found', 404);
}

/**
 * Moves a vendor-fulfilled sub-order to the next step:
 * Awaiting vendor processing → Processing → Ready for collection by courier (Shipday booked).
 * TODO: Replace with real API: POST /vendor/orders/:id/advance (creates the Shipday job)
 */
export function advanceVendorOrder(id, { parcels, weightKg } = {}) {
  const o = db.orders.find((x) => x.id === id);
  if (!o) return fail('Order not found', 404);
  if (o.fulfilment !== 'vendor') return fail('Martify fulfils this order from the warehouse.', 409);
  const next = { 'Awaiting vendor processing': 'Processing', Processing: 'Ready for collection by courier' }[o.status];
  if (!next) return fail('This order has already been handed over.', 409);
  if (next === 'Ready for collection by courier' && !(parcels >= 1 && weightKg > 0)) return fail('Enter the number of parcels and the packed weight.', 422);
  o.status = next;
  o.history = [...o.history, { status: next, at: nowIso() }];
  if (next === 'Ready for collection by courier') {
    o.shipdayRef = `SHPD-${Math.floor(55100000 + Math.random() * 9999)}`;
    o.parcels = parcels;
    o.packedWeightKg = weightKg;
  }
  return respond(o, 600);
}

/** Vendors may cancel an item only when it is out of stock, before it is handed over. TODO: Replace with real API */
export function cancelVendorOrder(id, reason) {
  const o = db.orders.find((x) => x.id === id);
  if (!o) return fail('Order not found', 404);
  if (!['Awaiting vendor processing', 'Processing'].includes(o.status)) return fail('This order can no longer be cancelled.', 409);
  if (!reason) return fail('Choose a reason.', 422);
  o.status = 'Cancelled';
  o.cancelReason = reason;
  o.history = [...o.history, { status: `Cancelled by vendor (${reason})`, at: nowIso() }];
  return respond(o, 500);
}

// ------------------------------------------------------------------ inbound stock

/** GET /vendor/warehouses (the nine provincial warehouses) */
export async function getWarehouses() {
  return (await http.get('/vendor/warehouses')).items;
}



/** TODO: Replace with real API: GET /vendor/inbound-shipments */
export function getInboundShipments() {
  return respond([...db.inbound].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

/**
 * Books an inbound shipment (ASN). The warehouse scans each unit on arrival and
 * records shortages and damage.
 * TODO: Replace with real API: POST /vendor/inbound-shipments
 */
export function createInboundShipment({ warehouseId, expectedAt, lines }) {
  if (!warehouseId) return fail('Choose a warehouse.', 422);
  if (!expectedAt) return fail('Choose the date you expect to deliver.', 422);
  const valid = lines.filter((l) => l.qty > 0);
  if (!valid.length) return fail('Add at least one product and quantity.', 422);
  const asn = { id: `ASN-2026-0${420 + db.inbound.length}`, warehouseId, createdAt: nowIso(), expectedAt, status: 'Booked', lines: valid.map((l) => ({ ...l, received: 0, damaged: 0 })) };
  db.inbound.unshift(asn);
  return respond(asn, 700);
}

/** Estimated handling fees for an inbound shipment. */
export function estimateHandling(lines) {
  return lines.reduce((sum, l) => {
    return sum + (WAREHOUSE_FEES[l.sizeBand ?? 'small'] ?? WAREHOUSE_FEES.small) * (Number(l.qty) || 0);
  }, 0);
}

// ------------------------------------------------------------------ shipping

/** GET /vendor/shipping-preferences */
export function getShippingPreferences() {
  return http.get('/vendor/shipping-preferences');
}

/** PUT /vendor/shipping-preferences */
export function saveShippingPreferences(prefs) {
  if (!prefs.retailPointEnabled && !prefs.homeDeliveryEnabled) return fail('Keep at least one delivery option switched on.', 422, 0);
  return http.put('/vendor/shipping-preferences', {
    defaultFulfilment: prefs.defaultFulfilment,
    homeDeliveryEnabled: prefs.homeDeliveryEnabled,
    retailPointEnabled: prefs.retailPointEnabled,
    handlingDays: Number(prefs.handlingDays) || 0,
    dispatchCutoff: prefs.dispatchCutoff,
    collectionWindow: prefs.collectionWindow ?? '',
    packagingNotes: prefs.packagingNotes ?? '',
    closedDates: prefs.closedDates ?? [],
  });
}

// ------------------------------------------------------------------ returns & reviews

/** TODO: Replace with real API: GET /vendor/returns */
export function getVendorReturns() {
  return respond(db.returns);
}

/** Vendor's decision after DC inspection: restock or record as damaged. TODO: Replace with real API */
export function decideVendorReturn(id, decision) {
  const r = db.returns.find((x) => x.id === id);
  if (!r) return fail('Return not found', 404);
  r.decision = decision;
  r.status = 'Closed';
  return respond(r, 400);
}

/** TODO: Replace with real API: GET /vendor/reviews */
export function getVendorReviews() {
  return respond([...db.reviews].sort((a, b) => b.at.localeCompare(a.at)));
}

/** Public reply under a review (moderated). TODO: Replace with real API: POST /vendor/reviews/:id/reply */
export function replyToReview(id, body) {
  const r = db.reviews.find((x) => x.id === id);
  if (!r) return fail('Review not found', 404);
  if (!body?.trim() || body.trim().length < 5) return fail('Write a short reply first.', 422);
  r.reply = { body: body.trim(), at: nowIso() };
  return respond(r, 400);
}

// ------------------------------------------------------------------ money

/** TODO: Replace with real API: GET /vendor/wallet */
export function getVendorWallet() {
  return respond({ ...db.wallet, bank: db.profile.bank, rules: PAYOUT_RULES });
}

/** TODO: Replace with real API: GET /vendor/payouts */
export function getVendorPayouts() {
  return respond({ payouts: db.payouts, available: db.wallet.available, bank: db.profile.bank, rules: PAYOUT_RULES });
}

/**
 * Requests a payout of available (cleared) funds to the verified bank account.
 * TODO: Replace with real API: POST /vendor/payouts
 */
export function requestPayout(amount) {
  if (!db.profile.bank.verified) return fail('Your bank account must be verified before payouts.', 403);
  if (!(amount >= PAYOUT_RULES.minimum)) return fail(`The minimum payout is R${PAYOUT_RULES.minimum}.`, 422);
  if (amount > db.wallet.available) return fail('That is more than your available balance.', 422);
  if (db.payouts.some((p) => p.status === 'Requested')) return fail('You already have a payout waiting to be paid.', 409);
  db.wallet.available = Math.round((db.wallet.available - amount) * 100) / 100;
  const payout = { id: `PAY-2026-1${20 + db.payouts.length}`, requestedAt: nowIso(), paidAt: null, account: `${db.profile.bank.bankName} •••• ${db.profile.bank.accountLast4}`, status: 'Requested', amount };
  db.payouts.unshift(payout);
  db.wallet.transactions.unshift({ id: `VTX-${Date.now().toString().slice(-4)}`, at: nowIso(), ref: payout.id, description: `Payout requested to ${payout.account}`, type: 'Payout', gross: -amount, commission: 0, fees: 0, net: -amount });
  return respond(payout, 700);
}

/** TODO: Replace with real API: GET /vendor/commission-statements */
export function getCommissionStatements() {
  return respond({ statements: commissionStatements, rates: COMMISSION_RATES, fees: WAREHOUSE_FEES });
}

// ------------------------------------------------------------------ promotions

/** TODO: Replace with real API: GET /vendor/promotions */
export function getVendorPromotions() {
  return respond({ promotions: db.promotions, coupons: db.coupons });
}

/** Vendors propose; Martify approves (Q26). TODO: Replace with real API: POST /vendor/promotions */
export function proposePromotion({ type, productId, price, startsAt, endsAt }) {
  const p = productById[productId];
  if (!p) return fail('Choose a product.', 422);
  if (!(price > 0 && price < p.price)) return fail('The promotional price must be lower than the current price.', 422);
  if (!startsAt || !endsAt || endsAt < startsAt) return fail('Check the start and end dates.', 422);
  if (type === 'One Day Only' && startsAt !== endsAt) return fail('One Day Only runs for a single day.', 422);
  const promo = { id: `PRM-${340 + db.promotions.length}`, type, productId, price, wasPrice: p.price, startsAt, endsAt, status: 'Awaiting Martify approval', fundedBy: 'Vendor', redemptions: 0 };
  db.promotions.unshift(promo);
  return respond(promo, 600);
}

/** TODO: Replace with real API: PATCH /vendor/coupons/:code */
export function toggleCoupon(code) {
  const c = db.coupons.find((x) => x.code === code);
  if (!c) return fail('Coupon not found', 404);
  c.status = c.status === 'Active' ? 'Paused' : 'Active';
  return respond(c, 300);
}

/** TODO: Replace with real API: DELETE /vendor/promotions/:id (only before approval) */
export function withdrawPromotion(id) {
  const p = db.promotions.find((x) => x.id === id);
  if (!p) return fail('Promotion not found', 404);
  if (p.status !== 'Awaiting Martify approval') return fail('Live promotions can only be ended by Martify.', 409);
  db.promotions = db.promotions.filter((x) => x.id !== id);
  return respond({ removed: id }, 300);
}

// ------------------------------------------------------------------ reports (sample data until Module 2)

/** TODO: Replace with real API: GET /vendor/reports?range= */
export function getVendorReports(range = '30d') {
  const factor = { '30d': 1, '90d': 2.9, ytd: 11.2 }[range] ?? 1;
  const perf = productPerformance.map((p) => ({ ...p, name: productById[p.productId]?.name, units: Math.round(p.units * factor), revenue: Math.round(p.revenue * factor), views: Math.round(p.views * factor) }));
  const revenue = perf.reduce((s, p) => s + p.revenue, 0);
  const units = perf.reduce((s, p) => s + p.units, 0);
  const views = perf.reduce((s, p) => s + p.views, 0);
  const returns = perf.reduce((s, p) => s + p.returns, 0);
  return respond({
    range,
    revenue,
    orders: Math.round(38 * factor),
    aov: revenue / Math.round(38 * factor),
    conversion: (Math.round(38 * factor) / views) * 100,
    returnRate: (returns / units) * 100,
    retailPointShare: perf.reduce((s, p) => s + p.retailPointShare * p.units, 0) / units,
    products: perf,
    dailySales,
  });
}

export { VENDOR_ID };

// ------------------------------------------------------------------ profile & application

/** GET /vendor/me (bank account shown as the last 4 digits only) */
export function getVendorProfile() {
  return http.get('/vendor/me');
}

/** PUT /vendor/profile */
export async function saveVendorProfile(p) {
  const a = p.dispatchAddress ?? {};
  const profile = await http.put('/vendor/profile', {
    entityType: p.entityType ?? 'company',
    legalName: p.legalName,
    storeName: p.storeName,
    registrationNo: p.registrationNo ?? '',
    ownerName: p.ownerName || p.contactName,
    contactName: p.contactName,
    email: p.email,
    phone: p.phone,
    category: p.category ?? '',
    addressLine1: a.line1 ?? '',
    addressLine2: a.line2 ?? '',
    suburb: a.suburb ?? '',
    city: a.city ?? '',
    province: a.province ?? '',
    postalCode: a.postalCode ?? '',
    vatRegistered: Boolean(p.vatRegistered),
    vatNo: p.vatNo ?? '',
    tagline: p.tagline,
    about: p.about,
  });
  return { profile, bankChanged: false };
}

/**
 * PUT /vendor/bank. Changing bank details clears the verified flag until Martify
 * checks the new bank confirmation letter.
 */
export function saveVendorBank(bank) {
  return http.put('/vendor/bank', { accountType: 'Business cheque', ...bank });
}

/**
 * Uploads one vendor document (PDF, JPG or PNG up to 10 MB).
 * Hosted site: presign, PUT to the file store, then POST /vendor/documents { type, uploadId, name }.
 * Local development: POST /vendor/documents (multipart: type + file).
 */
export async function uploadVendorDocument(kind, _label, file) {
  if (!file) return fail('Choose a file.', 422, 0);
  if (file.size > 10 * 1024 * 1024) return fail('Files must be 10 MB or smaller.', 422, 0);
  const pre = await presignFiles('/vendor/uploads/documents/presign', [file]);
  if (pre.direct) {
    await putToStorage(pre.items, [file]);
    return http.post('/vendor/documents', { type: kind, uploadId: pre.items[0].uploadId, name: file.name });
  }
  const form = new FormData();
  form.append('type', kind);
  form.append('file', file);
  return http.upload('/vendor/documents', form);
}

/**
 * Submits the vendor application with its documents. Creates the seller account
 * (unless already signed in), the vendor in Pending state and the encrypted bank details.
 * Hosted site: documents go straight to the file store, then POST /vendor-applications as JSON { data, uploads }.
 * Local development: POST /vendor-applications (multipart: "data" JSON + one file per document type).
 */
export async function submitVendorApplication(app, files = {}) {
  const entries = Object.entries(files).filter(([, file]) => file instanceof File);
  if (entries.length) {
    const pre = await presignFiles('/vendor-applications/uploads/presign', entries.map(([, f]) => f));
    if (pre.direct) {
      await putToStorage(pre.items, entries.map(([, f]) => f));
      const uploads = Object.fromEntries(entries.map(([type, f], i) => [type, { uploadId: pre.items[i].uploadId, name: f.name }]));
      return http.post('/vendor-applications', { data: app, uploads });
    }
  }
  const form = new FormData();
  form.append('data', JSON.stringify(app));
  for (const [type, file] of entries) form.append(type, file);
  return http.upload('/vendor-applications', form);
}
