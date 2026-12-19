/**
 * Mock Admin Control API, signed in as the Super Admin. In-memory for the session.
 * Every change appends an audit-log entry, as the real system must (planning doc 2.13).
 * TODO: Replace with real API (Laravel /api/admin/* endpoints with role checks).
 */
import { respond, fail } from './stubClient';
import { formatRand } from '../utils/format';
import { productById, products } from '../data/mockProducts';
import { vendorById } from '../data/mockVendors';
import { settings as storeSettings } from '../data/mockSettings';
import { WAREHOUSE_FEES, PAYOUT_RULES, vendorPromotions } from '../data/mockVendorPortal';
import * as M from '../data/mockAdmin';

const ME = { name: 'Dana Keller', role: 'Super Admin' };

const db = {
  staff: structuredClone(M.staff),
  customers: structuredClone(M.customers),
  orders: structuredClone(M.orders),
  vendors: structuredClone(M.adminVendors),
  categories: structuredClone(M.adminCategories),
  submissions: structuredClone(M.productSubmissions),
  catalogue: products.map((p) => ({ id: p.id, name: p.name, vendorId: p.vendorId, categoryId: p.categoryId, price: p.price, image: p.images[0], stock: p.stock, status: 'Published', brand: p.brand })),
  warehouses: structuredClone(M.warehouses),
  dcs: structuredClone(M.distributionCentres),
  retailPoints: structuredClone(M.adminRetailPoints),
  partners: structuredClone(M.deliveryPartners),
  shipments: structuredClone(M.shipments),
  inventory: structuredClone(M.inventory),
  returns: structuredClone(M.adminReturns),
  reviews: structuredClone(M.moderationReviews),
  tickets: structuredClone(M.adminTickets),
  payments: structuredClone(M.payments),
  rules: structuredClone(M.commissionRules),
  wallets: structuredClone(M.wallets),
  ledgers: {},
  martify: structuredClone(M.martifyLedger),
  payouts: structuredClone(M.payoutRequests),
  coupons: structuredClone(M.adminCoupons),
  templates: structuredClone(M.notificationTemplates),
  integrations: structuredClone(M.integrations),
  apiKeys: structuredClone(M.apiKeys),
  site: structuredClone(M.siteSettings),
  marketplace: {
    freeDeliveryThreshold: storeSettings.freeDeliveryThreshold,
    retailPointMaxWeightKg: storeSettings.retailPointMaxWeightKg,
    retailPointHoldDays: storeSettings.retailPointHoldDays,
    changeOfMindReturnDays: storeSettings.changeOfMindReturnDays,
    faultyReturnMonths: storeSettings.faultyReturnMonths,
    walletTopUpEnabled: storeSettings.walletTopUpEnabled,
    walletMaxBalance: storeSettings.walletMaxBalance,
    payoutMinimum: PAYOUT_RULES.minimum,
    payoutClearanceDays: PAYOUT_RULES.clearanceDays,
  },
  audit: structuredClone(M.auditLogs),
};

const nowIso = () => new Date().toISOString();
const find = (list, id, key = 'id') => list.find((x) => x[key] === id);
const vendorName = (id) => db.vendors.find((v) => v.id === id)?.name ?? vendorById[id]?.name ?? id;

/** Appends an audit entry (newest first). */
function log(action, target) {
  db.audit.unshift({ id: `AUD-${88421 + db.audit.length}`, at: nowIso(), actor: ME.name, role: ME.role, action, target, ip: '196.21.44.x' });
}

/** Wraps a mutation: runs it, logs it, returns the result after latency. */
function act(action, target, fn, ms = 400) {
  try {
    const out = fn();
    log(action, target);
    return respond(out, ms);
  } catch (err) {
    return fail(err.message, err.status ?? 422);
  }
}
function invalid(message, status = 422) {
  const e = new Error(message);
  e.status = status;
  throw e;
}

export { vendorName };

// ------------------------------------------------------------------ dashboard

/** TODO: Replace with real API: GET /admin/dashboard */
export function getAdminDashboard() {
  const done = ['Delivered', 'Collected by customer', 'Refunded'];
  const notPending = [...done, 'Cancelled', 'Payment failed', 'Partially refunded'];
  const gmv30 = M.gmvDaily.reduce((s, d) => s + d.amount, 0);
  const revenue = db.martify.reduce((s, l) => s + l.amount, 0);
  return respond({
    gmv30,
    gmvDaily: M.gmvDaily,
    ordersTotal: db.orders.length,
    ordersPending: db.orders.filter((o) => !notPending.includes(o.status)).length,
    ordersCompleted: db.orders.filter((o) => done.includes(o.status)).length,
    activeVendors: db.vendors.filter((v) => v.status === 'Approved').length,
    customers: db.customers.length,
    activeRetailPoints: db.retailPoints.filter((r) => r.status === 'Active').length,
    warehouseStock: db.inventory.reduce((s, i) => s + i.warehouse, 0),
    pendingShipments: db.shipments.filter((s) => !['Delivered', 'Received'].includes(s.status)).length,
    pendingReturns: db.returns.filter((r) => !['Refunded', 'Declined'].includes(r.status)).length,
    vendorSettlements: db.wallets.vendor.reduce((s, w) => s + w.available, 0),
    martifyRevenue: revenue,
    queues: {
      vendors: db.vendors.filter((v) => v.status === 'Pending review'),
      products: db.submissions.filter((p) => p.status === 'Pending review'),
      payouts: db.payouts.filter((p) => p.status === 'Requested'),
      reviews: db.reviews.filter((r) => r.status === 'Awaiting moderation').length,
      tickets: db.tickets.filter((t) => t.status === 'Open').length,
      paymentIssues: db.payments.filter((p) => ['Amount mismatch', 'Awaiting ITN'].includes(p.status)).length,
    },
    recentOrders: db.orders.slice(0, 6),
  });
}

// ------------------------------------------------------------------ orders & customers

export const getAdminOrders = () => respond(db.orders);
export const getAdminOrder = (id) => (find(db.orders, id) ? respond(find(db.orders, id)) : fail('Order not found', 404));

/** Cancels an order before packing; refunds go back to the original payment. TODO: Replace with real API */
export function cancelAdminOrder(id, reason) {
  return act('Cancelled order', `${id} (${reason})`, () => {
    const o = find(db.orders, id);
    if (!reason) invalid('Choose a reason.');
    if (!['Pending payment', 'Payment confirmed', 'Awaiting vendor processing', 'Processing'].includes(o.status)) invalid('Orders can only be cancelled before packing starts.', 409);
    o.status = 'Cancelled';
    return o;
  });
}

/** Extends the Retail Point hold. TODO: Replace with real API */
export function extendHold(id, days) {
  return act('Extended Retail Point hold', `${id} +${days} days`, () => {
    const o = find(db.orders, id);
    if (o.status !== 'Ready for collection') invalid('Only parcels waiting at a Retail Point can be extended.', 409);
    o.holdExtendedDays = (o.holdExtendedDays ?? 0) + days;
    return o;
  });
}

/** Refunds part or all of an order to its original payment method. TODO: Replace with real API (PayFast refund) */
export function refundOrder(id, amount, reason) {
  return act('Issued refund', `${id} · ${formatRand(amount)}`, () => {
    const o = find(db.orders, id);
    if (!(amount > 0) || amount > o.total - (o.refunded ?? 0)) invalid('Enter an amount up to what is left to refund.');
    if (!reason) invalid('Add a reason for the refund.');
    o.refunded = (o.refunded ?? 0) + amount;
    o.status = o.refunded >= o.total ? 'Refunded' : 'Partially refunded';
    return o;
  }, 700);
}

export const getCustomers = () => respond(db.customers);
export function setCustomerStatus(id, status) {
  return act(status === 'Suspended' ? 'Suspended customer' : 'Reactivated customer', id, () => {
    const c = find(db.customers, id);
    c.status = status;
    const w = find(db.wallets.customer, id, 'holderId');
    if (w) w.status = status === 'Suspended' ? 'Frozen' : 'Active';
    return c;
  });
}

// ------------------------------------------------------------------ vendors & catalogue

export const getAdminVendors = () => respond(db.vendors);

/** Approves, declines, suspends or reinstates a vendor. TODO: Replace with real API */
export function setVendorStatus(id, status, note) {
  const v = find(db.vendors, id);
  return act(`${status === 'Approved' ? (v?.status === 'Suspended' ? 'Reinstated' : 'Approved') : status} vendor`, v?.name ?? id, () => {
    if (['Declined', 'Suspended'].includes(status) && !note?.trim()) invalid('Add a reason. The vendor sees it in their email.');
    if (status === 'Approved' && v.status === 'Pending review' && v.documents.some((d) => d.status === 'Missing')) invalid('Required documents are missing. Ask the vendor to upload them first.', 409);
    v.status = status;
    v.statusNote = note ?? null;
    return v;
  });
}

export function setVendorCommission(id, rate) {
  const v = find(db.vendors, id);
  return act('Set vendor commission override', `${v.name} → ${rate === null ? 'category default' : `${Math.round(rate * 1000) / 10}%`}`, () => {
    if (rate !== null && !(rate > 0 && rate < 0.5)) invalid('Use a rate between 0% and 50%.');
    v.commissionOverride = rate;
    return v;
  });
}

export function setDocumentStatus(vendorId, type, status) {
  return act(`${status} document`, `${vendorName(vendorId)} · ${type}`, () => {
    const d = find(db.vendors, vendorId).documents.find((x) => x.type === type);
    d.status = status;
    return d;
  }, 250);
}

/** Catalogue plus submissions. TODO: Replace with real API: GET /admin/products */
export function getAdminProducts() {
  return respond([...db.submissions.map((s) => ({ ...s, submission: true })), ...db.catalogue]);
}

/** Approves or rejects a submitted product. TODO: Replace with real API */
export function reviewProduct(id, decision, reason) {
  const s = find(db.submissions, id) ?? find(db.catalogue, id);
  return act(decision === 'approve' ? 'Published product' : decision === 'reject' ? 'Rejected product' : 'Unpublished product', s?.name ?? id, () => {
    if (decision !== 'approve' && !reason?.trim()) invalid('Add a reason for the vendor.');
    s.status = decision === 'approve' ? 'Published' : decision === 'reject' ? 'Rejected' : 'Unpublished';
    s.rejectReason = decision === 'approve' ? null : reason;
    return s;
  });
}

export const getCategories = () => respond(db.categories);
export function saveCategory(c) {
  return act(c.id ? 'Updated category' : 'Created category', c.name, () => {
    if (!c.name?.trim()) invalid('Name is required.');
    if (!(c.rate >= 0 && c.rate < 0.5)) invalid('Commission must be between 0% and 50%.');
    if (db.categories.some((x) => x.name.toLowerCase() === c.name.trim().toLowerCase() && x.id !== c.id)) invalid('A category with that name exists.');
    if (c.id) return Object.assign(find(db.categories, c.id), c);
    const created = { ...c, id: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), skus: 0, active: true };
    db.categories.push(created);
    return created;
  });
}

/** Brands derived from the catalogue plus registered ones. TODO: Replace with real API */
const extraBrands = [];
export function getBrands() {
  const map = {};
  db.catalogue.forEach((p) => {
    map[p.brand] ??= { name: p.brand, vendorId: p.vendorId, products: 0, status: 'Active' };
    map[p.brand].products += 1;
  });
  return respond([...Object.values(map), ...extraBrands]);
}
export function registerBrand(name, vendorId) {
  return act('Registered brand', name, () => {
    if (!name?.trim()) invalid('Enter a brand name.');
    const b = { name: name.trim(), vendorId: vendorId || null, products: 0, status: 'Active' };
    extraBrands.push(b);
    return b;
  });
}

// ------------------------------------------------------------------ logistics

export const getWarehouses = () => respond(db.warehouses);
export const getDistributionCentres = () => respond(db.dcs);
export const getAdminRetailPoints = () => respond(db.retailPoints);
export const getDeliveryPartners = () => respond(db.partners);
export const getShipments = () => respond(db.shipments.map((s) => ({ ...s, partner: find(db.partners, s.partnerId)?.name, fromName: vendorName(s.from) })));
export const getInventory = () => respond(db.inventory);

export function setLocationStatus(kind, id, status) {
  const list = { warehouse: db.warehouses, dc: db.dcs, 'retail-point': db.retailPoints, partner: db.partners }[kind];
  const item = find(list, id);
  return act(`Set ${kind.replace('-', ' ')} status`, `${item.name} → ${status}`, () => {
    item.status = status;
    return item;
  }, 300);
}

/** Adds a Retail Point, warehouse, DC or delivery partner. TODO: Replace with real API */
export function addLocation(kind, data) {
  return act(`Added ${kind.replace('-', ' ')}`, data.name, () => {
    if (!data.name?.trim()) invalid('Name is required.');
    if (kind === 'retail-point') {
      if (!data.address?.trim()) invalid('Address is required.');
      const rp = { id: `RP-${30 + db.retailPoints.length}`, name: data.name, area: data.area || data.city, city: data.city, address: data.address, operator: data.operator || '—', capacity: Number(data.capacity) || 40, activeParcels: 0, collections30: 0, returns30: 0, overdue: 0, status: 'Onboarding', hours: data.hours || '' };
      db.retailPoints.push(rp);
      return rp;
    }
    if (kind === 'partner') {
      const dp = { id: `DP-0${db.partners.length + 1}`, name: data.name, vehicle: data.vehicle, zone: data.zone, via: 'Shipday', deliveries30: 0, failed30: 0, rating: null, status: 'Onboarding' };
      db.partners.push(dp);
      return dp;
    }
    const wh = { id: `WH-${data.code || 'NEW'}`, name: data.name, city: data.city, province: data.province, manager: null, capacity: Number(data.capacity) || 0, onHand: 0, inboundToday: 0, pickBacklog: 0, status: 'Planned' };
    db.warehouses.push(wh);
    return wh;
  });
}

// ------------------------------------------------------------------ returns, reviews, support

export const getAdminReturns = () => respond(db.returns.map((r) => ({ ...r, vendor: vendorName(r.vendorId) })));

/**
 * Advances a return: authorise / decline a request, or after DC inspection refund the
 * customer and record whether stock goes back or is damaged.
 * TODO: Replace with real API
 */
export function decideReturn(id, decision, note) {
  const r = find(db.returns, id);
  return act(`Return ${decision}`, id, () => {
    if (decision === 'decline' && !note?.trim()) invalid('Add a reason for the customer.');
    if (decision === 'authorise') r.status = 'Authorised';
    if (decision === 'decline') { r.status = 'Declined'; r.note = note; }
    if (decision === 'refund') {
      if (r.status !== 'Inspected') invalid('Refund after the DC has inspected the item.', 409);
      r.status = 'Refunded';
      r.debitVendor = !/damaged in transit/i.test(r.inspection ?? '');
    }
    return { ...r, vendor: vendorName(r.vendorId) };
  }, 500);
}

export const getModerationReviews = () => respond(db.reviews.map((r) => ({ ...r, product: productById[r.productId]?.name, vendor: vendorName(productById[r.productId]?.vendorId) })));
export function moderateReview(id, status, reason) {
  return act(status === 'Published' ? 'Approved review' : 'Removed review', id, () => {
    if (status === 'Removed' && !reason) invalid('Choose a reason.');
    const r = find(db.reviews, id);
    r.status = status;
    r.removeReason = reason ?? null;
    return r;
  }, 300);
}

export const getAdminTickets = () => respond(db.tickets);
export function updateTicket(id, changes) {
  return act('Updated ticket', `${id} ${Object.entries(changes).map(([k, v]) => `${k}: ${v}`).join(', ')}`, () => Object.assign(find(db.tickets, id), changes, { updatedAt: nowIso() }), 250);
}
export function replyTicket(id, body, { internal = false } = {}) {
  return act(internal ? 'Added internal note' : 'Replied to ticket', id, () => {
    if (!body?.trim()) invalid('Write a message first.');
    const t = find(db.tickets, id);
    t.messages = [...t.messages, { from: internal ? 'note' : 'agent', body: body.trim(), at: nowIso(), by: ME.name }];
    if (!internal) t.status = 'Awaiting customer';
    t.updatedAt = nowIso();
    t.assignee ??= ME.name;
    return t;
  });
}
/** Re-sends the Retail Point collection PIN by SMS (mocked until the SMS provider exists). */
export function resendCollectionPin(orderId) {
  return act('Re-sent collection PIN', orderId, () => ({ sentAt: nowIso(), channel: 'Email (SMS mocked)' }), 500);
}

// ------------------------------------------------------------------ money

export const getPayments = () => respond(db.payments);

/** Re-checks a payment directly with PayFast (never trust the browser return). TODO: Replace with real API */
export function verifyPayment(id) {
  return act('Re-verified payment with PayFast', id, () => {
    const p = find(db.payments, id);
    if (p.status === 'Awaiting ITN') { p.status = 'Complete'; p.verified = true; p.fee = Math.round(p.amount * 0.035 * 100) / 100; }
    else if (p.status === 'Amount mismatch') p.note = 'PayFast amount differs from order total. Hold the order and contact the customer.';
    return p;
  }, 900);
}

export const getCommissionRules = () => respond({ rules: db.rules, categories: db.categories, vendors: db.vendors.filter((v) => v.status !== 'Pending review'), fees: WAREHOUSE_FEES });

/**
 * Adds an effective-dated rule. The current rule for the same target is closed the day
 * before, so history is kept (planning doc 2.10).
 * TODO: Replace with real API: POST /admin/commission-rules
 */
export function addCommissionRule(rule) {
  return act('Added commission rule', `${rule.target} → ${rule.type === 'percent' ? `${Math.round(rule.value * 1000) / 10}%` : formatRand(rule.value)} from ${rule.effectiveFrom}`, () => {
    if (!rule.target) invalid('Choose what the rule applies to.');
    if (!(rule.value >= 0)) invalid('Enter a value.');
    if (rule.type === 'percent' && rule.value >= 0.5) invalid('Percentages must be under 50%.');
    if (!rule.effectiveFrom || rule.effectiveFrom < new Date().toISOString().slice(0, 10)) invalid('Rules start today or later; past periods are kept as they were.');
    const prev = db.rules.find((r) => r.target === rule.target && !r.effectiveTo);
    if (prev) {
      const d = new Date(rule.effectiveFrom);
      d.setDate(d.getDate() - 1);
      prev.effectiveTo = d.toISOString().slice(0, 10);
    }
    const created = { ...rule, id: `CR-${Date.now().toString(36)}`, effectiveTo: null, by: ME.name };
    db.rules.unshift(created);
    return created;
  });
}

export const getWallets = (type) => respond(db.wallets[type] ?? []);
export function getLedger(type, walletId) {
  db.ledgers[walletId] ??= M.ledgerFor(type, walletId);
  return respond(db.ledgers[walletId], 250);
}

/** Manual credit or debit with a reason; appears in the ledger and audit log. TODO: Replace with real API */
export function adjustWallet(type, walletId, amount, reason) {
  const w = find(db.wallets[type], walletId);
  return act(amount > 0 ? 'Manual wallet credit' : 'Manual wallet debit', `${walletId} · ${formatRand(Math.abs(amount))} · ${reason}`, () => {
    if (!amount) invalid('Enter an amount, e.g. 150 or -150.');
    if (!reason?.trim() || reason.trim().length < 5) invalid('Give a reason (at least 5 characters).');
    if (w.status === 'Frozen') invalid('This wallet is frozen.', 409);
    if (w.available + amount < 0) invalid('That would take the balance below zero.');
    if (type === 'customer' && w.available + amount > db.marketplace.walletMaxBalance) invalid(`Customer wallets are capped at R${db.marketplace.walletMaxBalance.toLocaleString('en-ZA')}.`);
    w.available = Math.round((w.available + amount) * 100) / 100;
    w.lastActivity = nowIso();
    db.ledgers[walletId] ??= M.ledgerFor(type, walletId);
    db.ledgers[walletId].unshift({ ref: `LED-${walletId.slice(-3)}-${Date.now().toString().slice(-5)}`, at: nowIso(), kind: amount > 0 ? 'Manual credit' : 'Manual debit', amount, by: ME.name, note: reason });
    return w;
  });
}

export function setWalletStatus(type, walletId, status) {
  return act(status === 'Frozen' ? 'Froze wallet' : 'Unfroze wallet', walletId, () => Object.assign(find(db.wallets[type], walletId), { status }), 300);
}

/** Pays out all available balances of one wallet type (batch settlement). TODO: Replace with real API */
export function settleWallets(type) {
  return act('Created batch settlement', type, () => {
    const due = db.wallets[type].filter((w) => w.status === 'Active' && w.bankVerified !== false && w.available >= db.marketplace.payoutMinimum);
    if (!due.length) invalid(`Nothing above the R${db.marketplace.payoutMinimum} minimum to settle.`, 409);
    const total = due.reduce((s, w) => s + w.available, 0);
    due.forEach((w) => {
      db.payouts.unshift({ id: `PAY-2026-${200 + db.payouts.length}`, type: { 'retail-point': 'Retail Point', 'delivery-partner': 'Delivery Partner', vendor: 'Vendor' }[type], holderId: w.holderId, holder: w.holder, bank: 'On file', bankVerified: true, amount: w.available, requestedAt: nowIso(), status: 'Approved' });
      w.available = 0;
    });
    return { count: due.length, total };
  }, 800);
}

export const getMartifyLedger = () => respond(db.martify);
export const getPayouts = () => respond(db.payouts);

/**
 * Moves a payout along: Requested → Approved → Paid. Unverified bank accounts stay on hold.
 * TODO: Replace with real API (bank file / PayFast payout)
 */
export function advancePayout(id, to) {
  const p = find(db.payouts, id);
  return act(to === 'Paid' ? 'Released payout' : `${to} payout`, `${id} · ${formatRand(p.amount)}`, () => {
    if (to !== 'Rejected' && !p.bankVerified) invalid('Bank account is not verified. Keep this on hold.', 409);
    p.status = to;
    if (to === 'Paid') p.paidAt = nowIso();
    return p;
  }, 500);
}
export function approveAllVerified() {
  return act('Approved all verified payouts', 'batch', () => {
    const list = db.payouts.filter((p) => p.status === 'Requested' && p.bankVerified);
    if (!list.length) invalid('No verified requests waiting.', 409);
    list.forEach((p) => { p.status = 'Approved'; });
    return list.length;
  }, 600);
}

// ------------------------------------------------------------------ promotions

db.proposals = vendorPromotions.map((p) => ({ ...p, vendor: 'Klang Audio Lab', product: productById[p.productId]?.name }));

/** Coupons plus vendor deal proposals. TODO: Replace with real API: GET /admin/promotions */
export function getPromotions() {
  return respond({ coupons: db.coupons, proposals: db.proposals });
}
export function decideProposal(id, approve, reason) {
  return act(approve ? 'Approved promotion' : 'Rejected promotion', id, () => {
    if (!approve && !reason?.trim()) invalid('Add a reason for the vendor.');
    const p = find(db.proposals, id);
    p.status = approve ? 'Approved' : 'Rejected';
    return p;
  });
}
export function saveCoupon(c) {
  return act('Created coupon', c.code, () => {
    const code = c.code?.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,16}$/.test(code ?? '')) invalid('Use 4–16 letters or numbers.');
    if (db.coupons.some((x) => x.code === code)) invalid('That code already exists.');
    if (!(c.value > 0) || (c.type === 'percent' && c.value > 90)) invalid('Enter a sensible discount.');
    if (!c.endsAt) invalid('Choose an end date.');
    const created = { ...c, code, used: 0, status: 'Active' };
    db.coupons.unshift(created);
    return created;
  });
}
export function toggleAdminCoupon(code) {
  const c = find(db.coupons, code, 'code');
  return act(c.status === 'Active' ? 'Paused coupon' : 'Resumed coupon', code, () => {
    if (c.status === 'Expired') invalid('Expired coupons cannot be resumed.', 409);
    c.status = c.status === 'Active' ? 'Paused' : 'Active';
    return c;
  }, 250);
}

// ------------------------------------------------------------------ governance

export const getStaff = () => respond({ staff: db.staff, roles: M.ROLES, modules: M.MODULES });
export function inviteStaff({ name, email, role, assignment }) {
  return act('Invited staff member', `${name} (${M.ROLES.find((r) => r.id === role)?.name})`, () => {
    if (!name?.trim()) invalid('Enter a name.');
    if (!/^\S+@\S+\.\S+$/.test(email ?? '')) invalid('Enter a valid email.');
    if (db.staff.some((s) => s.email === email)) invalid('That email is already on the team.');
    if (['warehouse-manager', 'dc-manager', 'retail-point-operator'].includes(role) && !assignment) invalid('Choose the location they are assigned to.');
    const s = { id: `STF-0${db.staff.length + 1}`, name, email, role, assignment: assignment || null, twoFactor: false, lastLoginAt: null, status: 'Invited' };
    db.staff.push(s);
    return s;
  });
}
export function updateStaff(id, changes) {
  const s = find(db.staff, id);
  return act(changes.status ? `${changes.status === 'Disabled' ? 'Disabled' : 'Enabled'} staff account` : 'Changed staff role', s.name, () => {
    if (s.id === 'STF-01' && changes.status === 'Disabled') invalid('You cannot disable your own account.', 409);
    return Object.assign(s, changes);
  }, 300);
}

export const getAuditLogs = () => respond(db.audit, 300);

export const getTemplates = () => respond({ templates: db.templates, variables: M.TEMPLATE_VARIABLES });
export function saveTemplate(t) {
  return act(t.id ? 'Edited notification template' : 'Created notification template', t.name, () => {
    if (!t.name?.trim() || !t.body?.trim()) invalid('Name and message are required.');
    if (t.channel !== 'SMS' && !t.subject?.trim()) invalid('Email templates need a subject.');
    const unknown = [...t.body.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).filter((v) => !M.TEMPLATE_VARIABLES.includes(v));
    if (unknown.length) invalid(`Unknown variable: {{${unknown[0]}}}`);
    if (t.id) return Object.assign(find(db.templates, t.id), t);
    const created = { ...t, id: `NT-${db.templates.length + 1}` };
    db.templates.push(created);
    return created;
  });
}

export const getIntegrations = () => respond({ integrations: db.integrations, keys: db.apiKeys });
export function testWebhook(id) {
  const i = find(db.integrations, id);
  if (i.status !== 'Connected') return fail(`${i.name} is not connected yet.`, 409);
  log('Sent test webhook', i.name);
  return respond({ ok: true, ms: 184 }, 900);
}
/** Creates an API key; the full secret is shown once. TODO: Replace with real API */
export function createApiKey(name, scopes) {
  return act('Generated API key', name, () => {
    if (!name?.trim()) invalid('Name the key so you know what uses it.');
    if (!scopes.length) invalid('Choose at least one permission.');
    const secret = `mtf_live_${Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
    const key = { id: `KEY-0${db.apiKeys.length + 1}`, name, prefix: secret.slice(0, 13), scopes, createdAt: nowIso(), lastUsedAt: null, status: 'Active' };
    db.apiKeys.unshift(key);
    return { key, secret };
  });
}
export function revokeApiKey(id) {
  return act('Revoked API key', id, () => Object.assign(find(db.apiKeys, id), { status: 'Revoked' }), 300);
}

export const getSiteSettings = () => respond({ site: db.site, marketplace: db.marketplace });
export function saveSiteSettings({ site, marketplace }) {
  return act('Published website settings', 'Homepage, banners and marketplace rules', () => {
    if (marketplace.retailPointMaxWeightKg <= 0 || marketplace.retailPointHoldDays < 1) invalid('Check the Retail Point limits.');
    if (marketplace.payoutMinimum < 0) invalid('Payout minimum cannot be negative.');
    db.site = site;
    db.marketplace = marketplace;
    return { site, marketplace };
  }, 700);
}

// ------------------------------------------------------------------ reports

/** Report catalogue (planning doc 2.14 plus finance reconciliation). */
export const REPORTS = [
  { id: 'sales', name: 'Sales summary', description: 'Daily, weekly or monthly GMV, orders and average order value.' },
  { id: 'sales-by-vendor', name: 'Sales by vendor', description: 'Gross sales, commission and net earnings per vendor.' },
  { id: 'sales-by-category', name: 'Sales by category', description: 'GMV and units by product category.' },
  { id: 'sales-by-province', name: 'Sales by province', description: 'Orders and GMV by delivery province.' },
  { id: 'sales-by-retail-point', name: 'Sales by Retail Point', description: 'Collections, returns and commission per branch.' },
  { id: 'sales-by-warehouse', name: 'Sales by warehouse', description: 'Units shipped and handling fees per warehouse.' },
  { id: 'reconciliation', name: 'Payments reconciliation', description: 'PayFast receipts against orders, fees and refunds.' },
  { id: 'vat', name: 'VAT on commission and fees', description: "Martify's own commission and fee income for SARS VAT returns." },
];

/** Builds CSV rows for a report from mock data. TODO: Replace with real API: GET /admin/reports/:id?from&to */
export function runReport(id) {
  const rows = {
    sales: [['Date', 'GMV (R)'], ...M.gmvDaily.map((d) => [d.date, d.amount])],
    'sales-by-vendor': [['Vendor', 'Gross sales 30d (R)', 'Products'], ...db.vendors.filter((v) => v.sales30).map((v) => [v.name, v.sales30, v.products])],
    'sales-by-category': [['Category', 'Active SKUs', 'Commission'], ...db.categories.map((c) => [c.name, c.skus, `${Math.round(c.rate * 100)}%`])],
    'sales-by-province': [['Province', 'Orders'], ['Gauteng', db.orders.length]],
    'sales-by-retail-point': [['Retail Point', 'Collections 30d', 'Returns 30d', 'Commission (R)'], ...db.retailPoints.map((r) => [r.name, r.collections30, r.returns30, (r.collections30 + r.returns30) * 10])],
    'sales-by-warehouse': [['Warehouse', 'Units on hand'], ...db.warehouses.map((w) => [w.name, w.onHand])],
    reconciliation: [['PayFast ref', 'Order', 'Amount (R)', 'Fee (R)', 'Status'], ...db.payments.map((p) => [p.id, p.orderId, p.amount, p.fee, p.status])],
    vat: [['Ledger ref', 'Category', 'Amount (R)'], ...db.martify.filter((l) => l.amount > 0).map((l) => [l.ref, l.category, l.amount])],
  }[id];
  log('Exported report', REPORTS.find((r) => r.id === id)?.name ?? id);
  return respond(rows, 600);
}
