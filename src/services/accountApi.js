/**
 * Mock customer-account API: profile, addresses, returns, refunds, wallet,
 * support tickets, notifications, invoices, reviews and POPIA data requests.
 * State lives in memory for the session, like services/apiStubs.js.
 * TODO: Replace with real API (Laravel /api/me/* endpoints).
 */
import { respond, fail } from './stubClient';
import { getMyOrders } from './apiStubs';
import { mockUser } from '../data/mockUser';
import { productById } from '../data/mockProducts';
import { vendorById } from '../data/mockVendors';
import { settings } from '../data/mockSettings';
import {
  RETURN_REASONS, mockNotifications, mockPreferences, mockRefunds, mockReturns, mockReviews, mockTickets, mockWalletTransactions,
} from '../data/mockAccount';

const DAY = 24 * 60 * 60 * 1000;

const db = {
  returns: [...mockReturns],
  refunds: [...mockRefunds],
  wallet: { balance: mockUser.walletBalance, transactions: [...mockWalletTransactions] },
  tickets: [...mockTickets],
  notifications: [...mockNotifications],
  preferences: { ...mockPreferences },
  reviews: [...mockReviews],
};

const nowIso = () => new Date().toISOString();
const nextId = (prefix, list) => `${prefix}-${Math.max(1000, ...list.map((x) => Number(x.id.split('-')[1]) || 0)) + 1}`;

// ------------------------------------------------------------------ dashboard

/** TODO: Replace with real API: GET /me/summary */
export async function getAccountSummary() {
  const orders = await getMyOrders();
  const active = orders.filter((o) => !['Delivered', 'Collected', 'Refunded', 'Cancelled', 'Payment failed'].includes(o.status));
  return respond({
    orders,
    activeCount: active.length,
    readyForCollection: orders.filter((o) => o.status === 'Ready for collection'),
    walletBalance: db.wallet.balance,
    openTickets: db.tickets.filter((t) => t.status !== 'Resolved').length,
    unreadNotifications: db.notifications.filter((n) => !n.read).length,
    activeReturns: db.returns.filter((r) => !['Refunded', 'Cancelled', 'Rejected'].includes(r.status)).length,
  }, 150);
}

// ------------------------------------------------------------------ profile

/** TODO: Replace with real API: PATCH /me */
export function updateProfile(data) {
  if (!data.firstName?.trim() || !data.lastName?.trim()) return fail('First and last name are required.', 422);
  if (!/^\S+@\S+\.\S+$/.test(data.email ?? '')) return fail('Enter a valid email address.', 422);
  // A changed email or mobile must be verified again with an OTP.
  const emailChanged = data.email !== mockUser.email;
  return respond({ ...data, emailVerified: !emailChanged }, 500);
}

/** TODO: Replace with real API: POST /me/password */
export function changePassword({ current, next }) {
  if (!current) return fail('Enter your current password.', 422);
  if (String(next).length < 8) return fail('Your new password must be at least 8 characters.', 422);
  return respond({ changedAt: nowIso() }, 600);
}

/** TODO: Replace with real API: PUT /me/notification-preferences */
export function getPreferences() {
  return respond(db.preferences, 150);
}

export function savePreferences(prefs) {
  db.preferences = { ...db.preferences, ...prefs };
  return respond(db.preferences, 250);
}

/** POPIA: export everything we hold about the customer. TODO: Replace with real API: POST /me/data-export */
export function requestDataExport() {
  return respond({ requestedAt: nowIso(), deliveredTo: mockUser.email }, 600);
}

/**
 * POPIA: delete my account. Order and financial records are kept for 5 years as
 * the law requires; personal details are anonymised. TODO: Replace with real API: DELETE /me
 */
export function requestAccountDeletion({ confirm }) {
  if (confirm !== 'DELETE') return fail('Type DELETE to confirm.', 422);
  return respond({ scheduledFor: new Date(Date.now() + 7 * DAY).toISOString() }, 700);
}

// ------------------------------------------------------------------ addresses

/** Validates one address. Returns an errors object (empty when valid). */
export function validateAddress(a) {
  const e = {};
  ['label', 'recipient', 'line1', 'suburb', 'city'].forEach((k) => { if (!a[k]?.trim()) e[k] = 'Required.'; });
  if (!/^\d{4}$/.test(a.postalCode ?? '')) e.postalCode = 'Use a 4-digit postal code.';
  if (a.phone && !/^(\+27|0)[1-8]\d{8}$/.test(a.phone.replace(/\s/g, ''))) e.phone = 'Enter a South African phone number.';
  return e;
}

/**
 * Saves (adds or updates) an address and returns the new list.
 * TODO: Replace with real API: POST /me/addresses, PUT /me/addresses/:id
 */
export function saveAddress(list, address) {
  const errors = validateAddress(address);
  if (Object.keys(errors).length) return fail('Please check the highlighted fields.', 422);
  const id = address.id ?? `addr-${Date.now().toString(36)}`;
  let next = address.id ? list.map((a) => (a.id === id ? { ...address } : a)) : [...list, { ...address, id }];
  if (address.isDefault || next.length === 1) next = next.map((a) => ({ ...a, isDefault: a.id === id }));
  return respond(next, 450);
}

/** TODO: Replace with real API: DELETE /me/addresses/:id */
export function deleteAddress(list, id) {
  const removed = list.find((a) => a.id === id);
  let next = list.filter((a) => a.id !== id);
  if (removed?.isDefault && next.length) next = next.map((a, i) => ({ ...a, isDefault: i === 0 }));
  return respond(next, 300);
}

// ------------------------------------------------------------------ returns

/** Date an item reached the customer (delivered or collected), if it has. */
function receivedAt(subOrder) {
  return [...subOrder.history].reverse().find((h) => /^(Delivered|Collected|Collected by customer)$/.test(h.status))?.at;
}

/**
 * Items the customer may return, with the window that applies to each.
 * Change of mind: 7 days from delivery; faulty goods: 6 months (from settings).
 * TODO: Replace with real API: GET /me/returnable-items
 */
export async function getReturnableItems() {
  const orders = await getMyOrders();
  const openItemKeys = new Set(db.returns.filter((r) => r.status !== 'Cancelled').flatMap((r) => r.items.map((i) => `${r.orderId}:${i.productId}`)));
  const items = orders.flatMap((o) => o.subOrders.flatMap((s) => {
    const at = receivedAt(s);
    if (!at || s.status === 'Refunded') return [];
    const days = (Date.now() - new Date(at).getTime()) / DAY;
    return s.items.map((it) => {
      const product = productById[it.productId];
      const returnable = product?.returnable !== false;
      const changeOfMindOk = returnable && days <= settings.changeOfMindReturnDays;
      const faultyOk = days <= settings.faultyReturnMonths * 30.4;
      return {
        ...it,
        key: `${o.id}:${it.productId}`,
        orderId: o.id,
        vendorId: s.vendorId,
        image: product?.images[0],
        receivedAt: at,
        changeOfMindOk,
        faultyOk,
        changeOfMindEndsAt: new Date(new Date(at).getTime() + settings.changeOfMindReturnDays * DAY).toISOString(),
        alreadyRequested: openItemKeys.has(`${o.id}:${it.productId}`),
      };
    });
  }));
  return respond(items, 250);
}

/** TODO: Replace with real API: GET /me/returns */
export function getReturns() {
  return respond(db.returns);
}

/** TODO: Replace with real API: GET /me/returns/:id */
export function getReturn(id) {
  const r = db.returns.find((x) => x.id === id);
  return r ? respond(r) : fail('Return not found', 404);
}

/**
 * Creates a return request. Faulty reasons may use the 6-month window; change of
 * mind only the 7-day window.
 * TODO: Replace with real API: POST /me/returns (multipart, with photos)
 */
export async function createReturn({ item, reason, condition, notes, dropOff, refundTo, photos = [] }) {
  const reasonDef = RETURN_REASONS.find((r) => r.value === reason);
  if (!item || !reasonDef) return fail('Choose an item and a reason.', 422);
  if (!reasonDef.faulty && !item.changeOfMindOk) return fail(`Change-of-mind returns must be requested within ${settings.changeOfMindReturnDays} days of delivery.`, 422);
  if (reasonDef.faulty && !item.faultyOk) return fail(`Faulty items can be returned within ${settings.faultyReturnMonths} months.`, 422);
  if (reasonDef.faulty && photos.length === 0) return fail('Please add at least one photo of the problem.', 422);
  const at = nowIso();
  const ret = {
    id: nextId('RET', db.returns),
    orderId: item.orderId,
    requestedAt: at,
    status: 'Requested',
    items: [{ productId: item.productId, name: item.name, variant: item.variant, qty: item.qty, price: item.price, vendorId: item.vendorId }],
    reason,
    condition,
    notes,
    photos: photos.map((p) => p.name),
    dropOff,
    refundTo,
    refundAmount: item.price * item.qty,
    history: [{ status: 'Requested', at }],
  };
  db.returns.unshift(ret);
  return respond(ret, 800);
}

/** Customers can cancel until the parcel is dropped off. TODO: Replace with real API: POST /me/returns/:id/cancel */
export function cancelReturn(id) {
  const r = db.returns.find((x) => x.id === id);
  if (!r) return fail('Return not found', 404);
  if (!['Requested', 'Authorised'].includes(r.status)) return fail('This return can no longer be cancelled.', 409);
  r.status = 'Cancelled';
  r.history = [...r.history, { status: 'Cancelled', at: nowIso() }];
  return respond(r, 400);
}

/** TODO: Replace with real API: GET /me/refunds */
export function getRefunds() {
  return respond(db.refunds);
}

// ------------------------------------------------------------------ wallet

/** TODO: Replace with real API: GET /me/wallet */
export function getWallet() {
  const pending = db.refunds.filter((r) => r.status === 'Pending' && r.destination === 'Martify Wallet').reduce((s, r) => s + r.amount, 0);
  return respond({ ...db.wallet, pending, topUpEnabled: settings.walletTopUpEnabled, maxBalance: settings.walletMaxBalance });
}

/**
 * Top-up via PayFast. Blocked while the admin switch is off; balance may not
 * exceed the wallet limit.
 * TODO: Replace with real API: POST /me/wallet/top-ups (returns a PayFast redirect)
 */
export function topUpWallet(amount, { force = false } = {}) {
  if (!settings.walletTopUpEnabled && !force) return fail('Wallet top-ups are not available yet.', 403);
  if (!(amount >= 50)) return fail('The minimum top-up is R50.', 422);
  if (db.wallet.balance + amount > settings.walletMaxBalance) return fail(`Your wallet balance cannot go over R${settings.walletMaxBalance.toLocaleString('en-ZA')}.`, 422);
  db.wallet.balance += amount;
  db.wallet.transactions.unshift({ id: `WTX-${Date.now().toString().slice(-5)}`, at: nowIso(), description: 'Wallet top-up via PayFast', type: 'Top-up', amount, balance: db.wallet.balance });
  return respond(db.wallet, 900);
}

// ------------------------------------------------------------------ support

/** TODO: Replace with real API: GET /me/tickets */
export function getTickets() {
  return respond([...db.tickets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
}

/** TODO: Replace with real API: GET /me/tickets/:id */
export function getTicket(id) {
  const t = db.tickets.find((x) => x.id === id);
  return t ? respond(t) : fail('Ticket not found', 404);
}

/** TODO: Replace with real API: POST /me/tickets (multipart) */
export function createTicket({ category, orderId, subject, message, attachments = [] }) {
  if (!category || !subject?.trim() || !message?.trim()) return fail('Choose a topic and fill in the subject and message.', 422);
  const at = nowIso();
  const ticket = {
    id: nextId('TKT', db.tickets),
    subject: subject.trim(),
    category,
    orderId: orderId || null,
    status: 'Open',
    createdAt: at,
    updatedAt: at,
    messages: [{ id: 'm1', from: 'customer', author: `${mockUser.firstName} ${mockUser.lastName}`, at, body: message.trim(), attachments: attachments.map((f) => f.name) }],
  };
  db.tickets.unshift(ticket);
  return respond(ticket, 700);
}

/** TODO: Replace with real API: POST /me/tickets/:id/messages */
export function replyToTicket(id, body) {
  const t = db.tickets.find((x) => x.id === id);
  if (!t) return fail('Ticket not found', 404);
  if (!body?.trim()) return fail('Write a message first.', 422);
  const at = nowIso();
  t.messages = [...t.messages, { id: `m${t.messages.length + 1}`, from: 'customer', author: `${mockUser.firstName} ${mockUser.lastName}`, at, body: body.trim() }];
  t.status = 'Open';
  t.updatedAt = at;
  return respond(t, 500);
}

/** TODO: Replace with real API: POST /me/tickets/:id/resolve */
export function resolveTicket(id) {
  const t = db.tickets.find((x) => x.id === id);
  if (!t) return fail('Ticket not found', 404);
  t.status = 'Resolved';
  t.updatedAt = nowIso();
  return respond(t, 400);
}

// ------------------------------------------------------------------ notifications

/** TODO: Replace with real API: GET /me/notifications */
export function getNotifications() {
  return respond(db.notifications, 200);
}

/** Marks the given ids (or all, when omitted) as read. TODO: Replace with real API: POST /me/notifications/read */
export function markNotificationsRead(ids) {
  db.notifications = db.notifications.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n));
  return respond(db.notifications, 150);
}

// ------------------------------------------------------------------ invoices

/**
 * Tax invoices are issued per vendor sub-order in the vendor's name (Martify acts
 * as agent). VAT is shown only when the vendor is VAT registered.
 * TODO: Replace with real API: GET /me/invoices (PDF via GET /me/invoices/:id.pdf)
 */
export async function getInvoices() {
  const orders = await getMyOrders();
  const invoices = orders
    .filter((o) => o.status !== 'Payment failed')
    .flatMap((o) => o.subOrders.map((s) => {
      const vendor = vendorById[s.vendorId];
      const total = s.items.reduce((sum, i) => sum + i.price * i.qty, 0);
      return {
        id: `INV-${s.id.replace('MTF-', '')}`,
        orderId: o.id,
        subOrderId: s.id,
        date: o.placedAt,
        vendorName: vendor?.name,
        vendorVatNo: vendor?.vatRegistered ? `4${String(vendor.id.length * 7919).padStart(9, '0')}` : null,
        paymentMethod: o.payment.method,
        items: s.items,
        total,
        vat: vendor?.vatRegistered ? Math.round((total * settings.vatRate) / (1 + settings.vatRate) * 100) / 100 : 0,
      };
    }));
  return respond(invoices, 250);
}

// ------------------------------------------------------------------ reviews

/**
 * Published reviews plus delivered items still awaiting one. Only verified buyers
 * can review (BUILD_PLAN Module 2).
 * TODO: Replace with real API: GET /me/reviews
 */
export async function getMyReviews() {
  const orders = await getMyOrders();
  const reviewed = new Set(db.reviews.map((r) => r.productId));
  const awaiting = [];
  orders.forEach((o) => o.subOrders.forEach((s) => {
    const at = receivedAt(s);
    if (!at) return;
    s.items.forEach((it) => {
      if (!reviewed.has(it.productId) && !awaiting.some((a) => a.productId === it.productId)) awaiting.push({ ...it, orderId: o.id, receivedAt: at });
    });
  }));
  return respond({ awaiting, published: db.reviews });
}

/** New reviews are moderated before they appear. TODO: Replace with real API: POST /me/reviews */
export function submitReview({ productId, orderId, rating, title, body }) {
  if (!(rating >= 1 && rating <= 5)) return fail('Choose a star rating.', 422);
  if (!body?.trim() || body.trim().length < 20) return fail('Please write at least 20 characters.', 422);
  const review = { id: nextId('REV', db.reviews), productId, orderId, rating, title: title?.trim() ?? '', body: body.trim(), publishedAt: nowIso(), helpful: 0, status: 'Awaiting moderation' };
  db.reviews.unshift(review);
  return respond(review, 600);
}
