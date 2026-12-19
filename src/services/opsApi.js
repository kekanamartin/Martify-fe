/**
 * Mock operations API for the warehouse, DC, Retail Point and delivery portals.
 * In-memory for the session. Every parcel and stock movement writes an event, as the
 * real system must ("every parcel movement is recorded", planning doc 2.5).
 * TODO: Replace with real API (Laravel /api/ops/* endpoints scoped to the signed-in
 * staff member's location, with Shipday webhooks for driver events).
 */
import { respond, fail } from './stubClient';
import { productById } from '../data/mockProducts';
import { adminRetailPoints, staff as adminStaff } from '../data/mockAdmin';
import * as O from '../data/mockOps';

const NOW = new Date('2026-12-18T10:00:00+02:00').getTime();
const DAY = 86400000;
const nowIso = () => new Date().toISOString();
const clone = (v) => structuredClone(v);

const db = {
  bins: clone(O.bins),
  asns: clone(O.asns),
  orders: clone(O.fulfilmentOrders),
  whManifests: clone(O.outboundManifests),
  quarantine: clone(O.quarantine),
  adjustments: clone(O.adjustments),
  transfers: clone(O.transfers),
  rosters: clone(O.rosters),
  chutes: clone(O.chutes),
  dcParcels: clone(O.dcParcels),
  linehauls: clone(O.linehauls),
  routes: clone(O.routes),
  dcManifests: clone(O.dcManifests),
  dcReturns: clone(O.dcReturns),
  discrepancies: clone(O.discrepancies),
  rpParcels: clone(O.rpParcels),
  rpReturns: clone(O.authorisedReturns),
  rpOutgoing: clone(O.rpOutgoing),
  rpTx: clone(O.rpTransactions),
  stops: clone(O.stops),
  earnings: clone(O.driverEarnings),
  profile: clone(O.staffSession),
  notifications: clone(O.staffNotifications),
  events: [],
  seq: 400,
};

const invalid = (msg) => fail(msg, 422);
const find = (list, id, key = 'id') => list.find((x) => x[key] === id);
const norm = (code) => String(code ?? '').trim().toUpperCase();
const next = (prefix) => `${prefix}-${String(++db.seq).padStart(4, '0')}`;

/** Records a movement event and returns it. */
function event(location, type, ref, detail, by) {
  const e = { id: `EV-${++db.seq}`, at: nowIso(), location, type, ref, detail, by };
  db.events.unshift(e);
  return e;
}
const done = (value, ms) => respond(value, ms);

/*
 * The portals share one parcel record (db.dcParcels), so a parcel packed at the warehouse
 * shows up at the DC, then at the Retail Point or on the driver's stops, and its status
 * follows it. TODO: Replace with real API (one parcels table; each portal reads its slice).
 */

/** Updates the shared parcel record so every portal sees the same status. */
function track(parcelId, status, extra = {}) {
  const p = find(db.dcParcels, parcelId);
  if (p) Object.assign(p, { status, ...extra });
}

const HOME_ZONES = [
  [/soweto|johannesburg central|newtown|braamfontein/i, 'Home: Johannesburg Central & Soweto'],
  [/pretoria|centurion|hatfield/i, 'Home: Pretoria & Centurion'],
];

/** The DC sort destination for a warehouse order: its Retail Point's chute, or the home-delivery zone. */
function dcDestination(o) {
  if (o.channel === 'Retail Point') return db.chutes.some((c) => c.destination === o.destination) ? o.destination : 'Pretoria & Centurion Retail Points';
  const where = `${o.destination} ${o.customer?.address ?? ''}`;
  return HOME_ZONES.find(([re]) => re.test(where))?.[1] ?? 'Home: Johannesburg North';
}

/** Mock collection PIN. TODO: Replace with real API (generated server-side, sent by SMS and email, never shown to staff). */
function mockPin(id) {
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return String(1000 + h);
}

/** Events for a location (most recent first). */
export function getEvents(location, limit = 8) {
  return done(db.events.filter((e) => e.location === location).slice(0, limit), 120);
}

// ============================================================ warehouse (WH-GP-01)

const WH = 'WH-GP-01';
const WH_USER = 'Johan Pretorius';
const available = (b) => b.onHand - b.reserved - b.damaged;
const binFor = (productId) => db.bins.find((b) => b.productId === productId);
const ageDays = (iso) => Math.floor((NOW - new Date(iso).getTime()) / DAY);

export function getWarehouseDashboard() {
  const today = '2026-12-18';
  const count = (s) => db.orders.filter((o) => o.status === s).length;
  const lowStock = db.bins.filter((b) => available(b) <= b.lowAt);
  const stats = {
    arriving: db.asns.filter((a) => a.expectedAt === today && a.status !== 'Received').length,
    awaiting: count('Awaiting allocation'),
    picking: count('Picking'),
    packing: count('Picked'),
    packed: count('Packed'),
    quarantine: db.quarantine.filter((q) => !q.disposition).length,
    transfers: db.transfers.filter((t) => ['Approved', 'In transit'].includes(t.status)).length,
    units: db.bins.reduce((s, b) => s + b.onHand, 0),
  };
  const alerts = [
    ...db.asns.filter((a) => a.status === 'Arrived').map((a) => ({ tone: 'info', icon: 'local_shipping', text: `${a.id} from ${a.vendor} is at ${a.dock}, waiting to be received.`, to: `/warehouse/receiving?asn=${a.id}` })),
    ...lowStock.map((b) => ({ tone: 'warning', icon: 'inventory', text: `${b.name} is low: ${available(b)} available in ${b.bin}.`, to: '/warehouse/inventory' })),
    ...db.bins.filter((b) => ageDays(b.receivedAt) > 35).map((b) => ({ tone: 'muted', icon: 'schedule', text: `${b.name} has been stored ${ageDays(b.receivedAt)} days; storage fees apply after 35.`, to: '/warehouse/inventory' })),
    ...db.discrepancies.filter((d) => d.status !== 'Resolved' && d.manifest?.startsWith('MAN-WH')).map((d) => ({ tone: 'danger', icon: 'report', text: `DC reported ${d.type.toLowerCase()} on ${d.parcel} (${d.manifest}).`, to: '/warehouse/dispatch' })),
  ];
  return done({ warehouse: O.WAREHOUSE, stats, alerts });
}

export const getAsns = () => done(db.asns);

/**
 * Scans one unit (or `qty` units) of an ASN line by barcode. Unknown barcodes are refused,
 * so stock never lands against the wrong product.
 */
export function scanReceive(asnId, code, qty = 1, damaged = false) {
  const asn = find(db.asns, asnId);
  if (!asn) return invalid('Delivery not found.');
  if (asn.status.startsWith('Received')) return invalid('This delivery is already closed.');
  const line = asn.lines.find((l) => l.barcode === norm(code) || l.sku === norm(code));
  if (!line) return invalid(`${code} is not on ${asn.id}. Set it aside and log it as extra stock.`);
  const n = Math.max(1, Math.floor(Number(qty) || 1));
  if (damaged) line.damaged += n;
  else line.received += n;
  asn.status = 'Receiving';
  return done({ asn: clone(asn), line: clone(line) }, 150);
}

/** Overwrites a line's counted quantities (for manual corrections before closing). */
export function setReceivedCount(asnId, productId, { received, damaged }) {
  const asn = find(db.asns, asnId);
  const line = asn?.lines.find((l) => l.productId === productId);
  if (!line) return invalid('Line not found.');
  if ([received, damaged].some((v) => !Number.isInteger(v) || v < 0)) return invalid('Counts must be whole numbers of 0 or more.');
  Object.assign(line, { received, damaged });
  asn.status = 'Receiving';
  return done(clone(asn), 120);
}

/**
 * Closes receiving: good units go to their bins and become available; damaged units go
 * to quarantine; shortages are recorded on the delivery for the vendor.
 */
export function completeReceiving(asnId, binsByProduct = {}) {
  const asn = find(db.asns, asnId);
  if (!asn) return invalid('Delivery not found.');
  if (asn.lines.every((l) => l.received + l.damaged === 0)) return invalid('Nothing has been scanned yet.');
  for (const l of asn.lines) {
    const existing = binFor(l.productId);
    const binId = norm(binsByProduct[l.productId] || existing?.bin);
    if (!binId && l.received) return invalid(`Choose a shelf location for ${l.name}.`);
    if (!/^[A-Z]-\d{2}-\d{2}$/.test(binId) && l.received) return invalid(`${binId} is not a valid shelf location (for example B-04-03).`);
  }
  let short = 0;
  for (const l of asn.lines) {
    const binId = norm(binsByProduct[l.productId]) || binFor(l.productId)?.bin;
    let bin = find(db.bins, binId, 'bin');
    if (l.received) {
      if (!bin) {
        const p = productById[l.productId];
        bin = { bin: binId, productId: l.productId, sku: p.sku, name: p.name, vendorId: p.vendorId, barcode: l.barcode, onHand: 0, reserved: 0, damaged: 0, lowAt: 8, receivedAt: nowIso() };
        db.bins.push(bin);
      }
      bin.onHand += l.received;
      bin.receivedAt = nowIso();
    }
    if (l.damaged) db.quarantine.unshift({ id: next('QTN'), returnId: null, productId: l.productId, sku: l.sku, name: l.name, vendorId: asn.vendorId, grade: 'D · Damaged', note: `Damaged on arrival (${asn.id}), ${l.damaged} unit${l.damaged > 1 ? 's' : ''}`, disposition: null, receivedAt: nowIso() });
    short += Math.max(0, l.expected - l.received - l.damaged);
  }
  const issues = short > 0 || asn.lines.some((l) => l.damaged > 0);
  asn.status = issues ? 'Received with issues' : 'Received';
  asn.receivedAt = nowIso();
  asn.shortUnits = short;
  event(WH, 'Received stock', asn.id, `${asn.lines.reduce((s, l) => s + l.received, 0)} good units${short ? `, ${short} short` : ''}`, WH_USER);
  return done(clone(asn));
}

export const getBins = () => done(db.bins.map((b) => ({ ...b, available: available(b), ageDays: ageDays(b.receivedAt) })));

export const getFulfilmentOrders = () => done(db.orders);

/** Reserves stock for orders, oldest first; orders without enough stock stay unallocated. */
export function allocateOrders(ids) {
  const list = db.orders.filter((o) => ids.includes(o.id) && ['Awaiting allocation', 'Short stock'].includes(o.status)).sort((a, b) => a.placedAt.localeCompare(b.placedAt));
  if (!list.length) return invalid('Choose orders that are waiting for allocation.');
  let ok = 0;
  let tote = 20 + db.orders.filter((o) => o.tote).length;
  for (const o of list) {
    const bin = binFor(o.productId);
    if (!bin || available(bin) < o.qty) { o.status = 'Short stock'; continue; }
    bin.reserved += o.qty;
    Object.assign(o, { status: 'Picking', bin: bin.bin, tote: `T-${++tote}` });
    ok += 1;
    event(WH, 'Allocated', o.id, `${o.qty} × ${o.sku} from ${bin.bin}`, WH_USER);
  }
  return done({ allocated: ok, short: list.length - ok });
}

/** Confirms a pick: the picker must scan the right shelf and the right product. */
export function confirmPick(orderId, binScan, itemScan) {
  const o = find(db.orders, orderId);
  if (!o || o.status !== 'Picking') return invalid('This order is not waiting to be picked.');
  const bin = find(db.bins, o.bin, 'bin');
  if (norm(binScan) !== o.bin) return invalid(`Wrong shelf. Go to ${o.bin}.`);
  if (![bin.barcode, bin.sku].includes(norm(itemScan))) return invalid(`That item is not ${o.name}. Check the barcode.`);
  o.status = 'Picked';
  o.pickedAt = nowIso();
  event(WH, 'Picked', o.id, `${o.qty} × ${o.sku} into ${o.tote}`, 'Tumelo Radebe');
  return done(clone(o), 150);
}

/** Reports a short pick: the reservation is released and the order goes back for allocation. */
export function reportShortPick(orderId, found) {
  const o = find(db.orders, orderId);
  if (!o || o.status !== 'Picking') return invalid('This order is not waiting to be picked.');
  const bin = find(db.bins, o.bin, 'bin');
  const f = Math.max(0, Math.min(Number(found) || 0, o.qty - 1));
  bin.reserved -= o.qty;
  const missing = Math.max(0, bin.onHand - bin.reserved - bin.damaged - f);
  bin.onHand -= missing;
  db.adjustments.unshift({ id: next('ADJ'), bin: bin.bin, productId: bin.productId, sku: bin.sku, name: bin.name, delta: -missing, reason: 'Short pick (cycle count needed)', by: 'Tumelo Radebe', at: nowIso() });
  Object.assign(o, { status: 'Short stock', bin: null, tote: null });
  event(WH, 'Short pick', o.id, `${bin.bin} counted ${f}`, 'Tumelo Radebe');
  return done(clone(o));
}

/** Packs an order into a parcel with a tracking number. Retail Point parcels must fit the weight limit. */
export function packOrder(orderId, { carton, weightKg }) {
  const o = find(db.orders, orderId);
  if (!o || o.status !== 'Picked') return invalid('This order has not been picked yet.');
  const box = O.CARTONS.find((c) => c.id === carton);
  const w = Number(weightKg);
  if (!box) return invalid('Choose a box.');
  if (!(w > 0)) return invalid('Weigh the parcel and enter its weight.');
  if (w > box.maxKg) return invalid(`Too heavy for this box (maximum ${box.maxKg} kg).`);
  if (o.channel === 'Retail Point' && (w > 20 || carton === 'XL')) return invalid('Retail Points take parcels up to 20 kg. Ask support to switch this order to home delivery.');
  const bin = find(db.bins, o.bin, 'bin');
  bin.onHand -= o.qty;
  bin.reserved -= o.qty;
  Object.assign(o, { status: 'Packed', carton, weightKg: w, parcelId: `MTF-TRK-${700400 + db.seq++}`, packedAt: nowIso() });
  event(WH, 'Packed', o.id, `${o.parcelId}, ${w} kg`, 'Bheki Ngcobo');
  return done(clone(o));
}

export function getOutboundManifests() {
  const loading = db.whManifests.find((m) => m.status === 'Loading');
  if (loading) loading.parcels = db.orders.filter((o) => o.status === 'Packed').map((o) => o.parcelId);
  return done({ manifests: db.whManifests, packed: db.orders.filter((o) => o.status === 'Packed') });
}

/** Closes the loading manifest and sends it to the DC. */
export function dispatchManifest(id) {
  const m = find(db.whManifests, id);
  if (!m || m.status !== 'Loading') return invalid('This manifest is not open for loading.');
  const packed = db.orders.filter((o) => o.status === 'Packed');
  if (!packed.length) return invalid('No packed parcels to send.');
  m.parcels = packed.map((o) => o.parcelId);
  m.status = 'Dispatched';
  m.dispatchedAt = nowIso();
  packed.forEach((o) => {
    o.status = 'Dispatched to DC';
    if (!find(db.dcParcels, o.parcelId)) db.dcParcels.unshift({ id: o.parcelId, orderId: o.id.replace(/-[A-Z]$/, ''), destination: dcDestination(o), inbound: m.id, status: 'Expected', weightKg: o.weightKg, customer: o.customer });
  });
  const eta = new Date(Date.now() + 2 * 3600000).toISOString();
  const lh = find(db.linehauls, m.id);
  if (lh) Object.assign(lh, { expected: m.parcels.length, status: 'On the way', eta });
  else db.linehauls.unshift({ id: m.id, origin: 'Gauteng Warehouse', type: 'Warehouse', bay: 'Inbound A', expected: m.parcels.length, received: 0, status: 'On the way', eta });
  db.whManifests.unshift({ id: `MAN-WH-1218-0${db.whManifests.filter((x) => x.id.startsWith('MAN-WH-1218')).length + 1}`, to: 'Johannesburg DC', driver: 'Next Shipday collection', bay: 'Bay 1', cutoff: new Date(Date.now() + 6 * 3600000).toISOString(), status: 'Loading', parcels: [] });
  event(WH, 'Dispatched', m.id, `${m.parcels.length} parcels to Johannesburg DC`, 'Yusuf Ebrahim');
  return done(clone(m));
}

export const getQuarantine = () => done(db.quarantine);

/** Decides what happens to a quarantined item. Only grade A or B items can go back on the shelf. */
export function disposeQuarantine(id, disposition) {
  const q = find(db.quarantine, id);
  if (!q || q.disposition) return invalid('This item has already been dealt with.');
  if (disposition === 'Restocked' && !/^[AB]/.test(q.grade)) return invalid('Only grade A or B items can be restocked.');
  q.disposition = disposition;
  q.decidedAt = nowIso();
  if (disposition === 'Restocked') {
    const bin = binFor(q.productId);
    if (bin) bin.onHand += 1;
  }
  event(WH, disposition, q.id, q.name, WH_USER);
  return done(clone(q));
}

export const getAdjustments = () => done(db.adjustments);

/** Records a stock adjustment. Stock can never drop below what is already reserved for orders. */
export function addAdjustment({ bin: binId, delta, reason, note }) {
  const bin = find(db.bins, norm(binId), 'bin');
  const d = Number(delta);
  if (!bin) return invalid('Shelf location not found.');
  if (!Number.isInteger(d) || d === 0) return invalid('Enter a whole number, for example -2 or 3.');
  if (!reason) return invalid('Choose a reason.');
  if (bin.onHand + d < bin.reserved) return invalid(`Only ${bin.onHand - bin.reserved} unreserved units are in ${bin.bin}.`);
  bin.onHand += d;
  const adj = { id: next('ADJ'), bin: bin.bin, productId: bin.productId, sku: bin.sku, name: bin.name, delta: d, reason, note: note?.trim() || null, by: WH_USER, at: nowIso() };
  db.adjustments.unshift(adj);
  event(WH, 'Adjusted stock', adj.id, `${bin.bin} ${d > 0 ? '+' : ''}${d}`, WH_USER);
  return done(adj);
}

export const getTransfers = () => done(db.transfers);

/** Requests a transfer to another warehouse. An administrator approves it before it moves. */
export function requestTransfer({ to, productId, qty }) {
  const bin = binFor(productId);
  const n = Number(qty);
  if (!to) return invalid('Choose the receiving warehouse.');
  if (!bin) return invalid('Choose a product held here.');
  if (!Number.isInteger(n) || n < 1) return invalid('Enter how many units to send.');
  if (n > available(bin)) return invalid(`Only ${available(bin)} units are available to send.`);
  const t = { id: `TRF-${String(db.transfers.length + 4).padStart(4, '0')}`, from: WH, to, productId, sku: bin.sku, name: bin.name, qty: n, requestedBy: WH_USER, status: 'Awaiting admin approval', requestedAt: nowIso() };
  db.transfers.unshift(t);
  event(WH, 'Transfer requested', t.id, `${n} × ${bin.sku} to ${to}`, WH_USER);
  return done(t);
}

/** Sends an approved transfer. Stock leaves this warehouse now but is not available anywhere until received. */
export function dispatchTransfer(id) {
  const t = find(db.transfers, id);
  if (!t || t.from !== WH || t.status !== 'Approved') return invalid('Only approved outgoing transfers can be sent.');
  const bin = binFor(t.productId);
  if (available(bin) < t.qty) return invalid(`Only ${available(bin)} units are available.`);
  bin.onHand -= t.qty;
  Object.assign(t, { status: 'In transit', dispatchedAt: nowIso() });
  event(WH, 'Transfer sent', t.id, `${t.qty} × ${t.sku}`, WH_USER);
  return done(clone(t));
}

/** Confirms receipt of an incoming transfer; only now does the stock become available here. */
export function receiveTransfer(id, receivedQty) {
  const t = find(db.transfers, id);
  if (!t || t.to !== WH || t.status !== 'In transit') return invalid('Only incoming transfers in transit can be received.');
  const n = Number(receivedQty);
  if (!Number.isInteger(n) || n < 0 || n > t.qty) return invalid(`Enter a count from 0 to ${t.qty}.`);
  const bin = binFor(t.productId);
  if (bin) { bin.onHand += n; bin.receivedAt = nowIso(); }
  Object.assign(t, { status: n === t.qty ? 'Received' : 'Received short', receivedQty: n, receivedAt: nowIso() });
  event(WH, 'Transfer received', t.id, `${n} of ${t.qty} units`, WH_USER);
  return done(clone(t));
}

export function getWarehouseReport() {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(NOW - (13 - i) * DAY);
    const seed = (i * 37) % 23;
    return { label: d.toLocaleDateString('en-ZA', { day: 'numeric', timeZone: 'Africa/Johannesburg' }), detail: d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Johannesburg' }), value: 38 + seed + (i % 7 === 6 ? -20 : 0) };
  });
  const received = db.asns.filter((a) => a.status.startsWith('Received'));
  const expected = received.reduce((s, a) => s + a.lines.reduce((x, l) => x + l.expected, 0), 0);
  const damaged = received.reduce((s, a) => s + a.lines.reduce((x, l) => x + l.damaged, 0), 0);
  const shortUnits = received.reduce((s, a) => s + a.lines.reduce((x, l) => x + Math.max(0, l.expected - l.received - l.damaged), 0), 0);
  return done({
    shipped: days,
    kpis: {
      packedToday: db.orders.filter((o) => ['Packed', 'Dispatched to DC'].includes(o.status)).length,
      unitsOnHand: db.bins.reduce((s, b) => s + b.onHand, 0),
      receivingDamage: expected ? damaged / expected : 0,
      shortUnits,
      adjustments: db.adjustments.length,
      agedLines: db.bins.filter((b) => ageDays(b.receivedAt) > 35).length,
    },
    bins: db.bins.map((b) => ({ ...b, available: available(b), ageDays: ageDays(b.receivedAt) })),
  });
}

// ============================================================ shared rosters

/** Staff roster for a location ('warehouse' | 'dc' | 'retail'). */
export const getRoster = (location) => done(db.rosters[location]);

export function addRosterMember(location, { name, role, zone, shift }) {
  if (!name?.trim() || name.trim().length < 3) return invalid('Enter their full name.');
  if (!role) return invalid('Choose a role.');
  const m = { id: `${location[0].toUpperCase()}S-${String(db.rosters[location].length + 1).padStart(2, '0')}`, name: name.trim(), role, zone: zone?.trim() || '—', shift: shift?.trim() || 'Not set', status: 'Invited' };
  db.rosters[location].push(m);
  return done(m);
}

export function setRosterStatus(location, id, status) {
  const m = find(db.rosters[location], id);
  if (!m) return invalid('Staff member not found.');
  if (/Manager|Operator/.test(m.role) && status === 'Disabled') return invalid('The location manager can only be changed by a Martify admin.');
  m.status = status;
  return done(clone(m));
}

// ============================================================ distribution centre (DC-GP-01)

const DCL = 'DC-GP-01';
const DC_USER = 'Sifiso Khoza';

export function getDcDashboard() {
  const by = (s) => db.dcParcels.filter((p) => p.status === s).length;
  return done({
    dc: O.DC,
    stats: {
      expected: by('Expected'),
      toSort: by('Received at DC'),
      sorted: by('Sorted'),
      onVans: by('On van'),
      inbound: db.linehauls.filter((l) => l.status !== 'Received' && l.status !== 'Closed').length,
      returns: db.dcReturns.filter((r) => r.status === 'Received at DC').length,
      discrepancies: db.discrepancies.filter((d) => d.status !== 'Resolved').length,
    },
    chutes: db.chutes,
    alerts: [
      ...db.chutes.filter((c) => c.filled / c.capacity >= 0.75).map((c) => ({ tone: 'warning', icon: 'inventory_2', text: `${c.id} (${c.destination}) is ${Math.round((c.filled / c.capacity) * 100)}% full. Swap the cage.`, to: '/dc/scanning' })),
      ...db.discrepancies.filter((d) => d.status === 'Open').map((d) => ({ tone: 'danger', icon: 'report', text: `${d.id}: ${d.type.toLowerCase()} ${d.parcel}.`, to: '/dc/discrepancies' })),
      ...db.routes.filter((r) => !r.driverId).map((r) => ({ tone: 'warning', icon: 'person_off', text: `${r.name} has no driver yet.`, to: '/dc/route-allocation' })),
    ],
  });
}

export const getLinehauls = () => done(db.linehauls);

/** Closes receiving for an inbound load. Parcels on the manifest that were never scanned become discrepancies. */
export function closeLinehaul(id) {
  const l = find(db.linehauls, id);
  if (!l) return invalid('Load not found.');
  const missing = db.dcParcels.filter((p) => p.inbound === id && p.status === 'Expected');
  missing.forEach((p) => {
    p.status = 'Missing';
    db.discrepancies.unshift({ id: next('DSC'), parcel: p.id, manifest: id, type: 'Missing parcel', severity: 'Urgent', status: 'Open', note: 'On manifest, not scanned when receiving closed.', at: nowIso(), by: DC_USER });
  });
  l.status = 'Closed';
  const wm = find(db.whManifests, id);
  if (wm) wm.status = missing.length ? 'Received with issues' : 'Received at DC';
  event(DCL, 'Receiving closed', id, missing.length ? `${missing.length} missing` : 'All parcels received', DC_USER);
  return done({ missing: missing.length });
}

/** Marks an inbound load as arrived at its bay. */
export function arriveLinehaul(id) {
  const l = find(db.linehauls, id);
  if (!l || l.status === 'Received' || l.status === 'Closed') return invalid('This load has already arrived.');
  if (l.status === 'Loading at origin') return invalid('This load is still being loaded at the warehouse.');
  l.status = 'At bay';
  event(DCL, 'Arrived', id, l.bay, DC_USER);
  return done(clone(l));
}

/**
 * The DC scan station. In "receive" mode an expected parcel is booked in; in "sort" mode a
 * received parcel is told which chute to go to. Return parcels go to the returns cage.
 */
export function dcScan(code, mode) {
  const c = norm(code);
  const ret = db.dcReturns.find((r) => r.parcel === c || r.id === c);
  if (ret) {
    if (ret.status !== 'In transit to DC') return invalid(`${ret.id} is already at the DC (${ret.status.toLowerCase()}).`);
    ret.status = 'Received at DC';
    const rl = find(db.linehauls, ret.inbound);
    if (rl) { rl.received += 1; rl.status = rl.received >= rl.expected ? 'Received' : 'Receiving'; }
    track(ret.parcel, 'Received at DC');
    event(DCL, 'Return received', ret.id, `from ${ret.from}`, DC_USER);
    return done({ kind: 'return', chute: find(db.chutes, 'CH-R'), parcel: clone(ret), message: 'Return booked in. Put it in the returns cage.' }, 150);
  }
  const p = find(db.dcParcels, c);
  if (!p) return invalid(`${c} is not expected here. Put it aside and log an extra parcel.`);
  if (mode === 'receive') {
    if (p.status !== 'Expected' && p.status !== 'Missing') return invalid(`${p.id} was already received.`);
    if (find(db.linehauls, p.inbound)?.status === 'Loading at origin') return invalid(`${p.id} has not left the warehouse yet.`);
    p.status = 'Received at DC';
    const l = find(db.linehauls, p.inbound);
    if (l) { l.received += 1; if (l.status !== 'Closed') l.status = l.received >= l.expected ? 'Received' : 'Receiving'; }
    const wm = find(db.whManifests, p.inbound);
    if (wm && l?.status === 'Received') wm.status = 'Received at DC';
    event(DCL, 'Received', p.id, `from ${p.inbound}`, DC_USER);
    return done({ kind: 'received', parcel: clone(p), message: `Received. Destination: ${p.destination}.` }, 150);
  }
  if (p.status === 'Expected') return invalid(`${p.id} has not been received yet. Switch to Receive first.`);
  if (p.status !== 'Received at DC') return invalid(`${p.id} is already sorted to ${p.chute}.`);
  const chute = db.chutes.find((ch) => ch.destination === p.destination);
  if (!chute) return invalid('No chute for this destination. Ask the DC manager.');
  if (chute.filled >= chute.capacity) return invalid(`${chute.id} is full. Swap the cage first.`);
  chute.filled += 1;
  Object.assign(p, { status: 'Sorted', chute: chute.id });
  event(DCL, 'Sorted', p.id, `to ${chute.id}`, 'Michelle Daniels');
  return done({ kind: 'sorted', parcel: clone(p), chute: clone(chute), message: `Put it in ${chute.id}.` }, 150);
}

/** Starts a new empty cage on a chute after the full one is moved to the van bay. */
export function swapCage(chuteId) {
  const ch = find(db.chutes, chuteId);
  if (!ch) return invalid('Chute not found.');
  event(DCL, 'Cage swapped', ch.id, `${ch.filled} parcels to van bay`, 'Michelle Daniels');
  ch.staged = (ch.staged ?? 0) + ch.filled;
  ch.filled = 0;
  return done(clone(ch));
}

export const getDcParcels = () => done(db.dcParcels);
export const getChutes = () => done(db.chutes);

export function getRoutes() {
  return done({ routes: db.routes, drivers: O.drivers, chutes: db.chutes });
}

/** Sets which chutes (and so which destinations) a route carries. */
export function setRouteChutes(routeId, chuteIds) {
  const r = find(db.routes, routeId);
  if (!r || r.status !== 'Planning') return invalid('Only routes still in planning can change.');
  for (const other of db.routes) if (other.id !== routeId) other.chutes = other.chutes.filter((c) => !chuteIds.includes(c));
  r.chutes = chuteIds;
  return done(clone(r), 150);
}

export function assignRouteDriver(routeId, driverId, van) {
  const r = find(db.routes, routeId);
  if (!r || r.status !== 'Planning') return invalid('Only routes still in planning can change.');
  if (driverId && db.routes.some((x) => x.id !== routeId && x.driverId === driverId && x.status !== 'Dispatched')) return invalid('This driver already has a route today.');
  Object.assign(r, { driverId: driverId || null, van: van?.trim().toUpperCase() || r.van });
  return done(clone(r), 150);
}

/** Confirms a route is loaded and creates its sealed dispatch manifest. */
export function confirmRouteLoad(routeId, sealNo) {
  const r = find(db.routes, routeId);
  if (!r || r.status !== 'Planning') return invalid('This route is already loaded.');
  if (!r.driverId) return invalid('Assign a driver first.');
  if (!r.chutes.length) return invalid('Add at least one chute to the route.');
  if (!/^SEAL-\d{5}$/.test(norm(sealNo))) return invalid('Scan the van seal (for example SEAL-30420).');
  const parcels = db.dcParcels.filter((p) => p.status === 'Sorted' && r.chutes.includes(p.chute));
  const count = r.chutes.reduce((sum, c) => { const ch = find(db.chutes, c); return sum + ch.filled + (ch.staged ?? 0); }, 0);
  if (!count) return invalid('Nothing is sorted for this route yet.');
  parcels.forEach((p) => { p.status = 'On van'; p.route = r.id; });
  r.chutes.forEach((c) => { const ch = find(db.chutes, c); ch.filled = 0; ch.staged = 0; });
  r.status = 'Loaded';
  const m = { id: `MAN-DC-${r.id.replace('RT-', '')}`, routeId: r.id, driverId: r.driverId, parcels: count, status: 'Sealed', sealNo: norm(sealNo), dispatchedAt: null, signedBy: null };
  db.dcManifests.unshift(m);
  event(DCL, 'Route loaded', r.id, `${count} parcels, ${m.sealNo}`, 'Pieter Swart');
  return done(m);
}

export const getDcManifests = () => done({ manifests: db.dcManifests, drivers: O.drivers, routes: db.routes });

/** The driver signs for a sealed manifest and the van leaves. */
export function dispatchDcManifest(id, signedBy) {
  const m = find(db.dcManifests, id);
  if (!m || m.status !== 'Sealed') return invalid('Only sealed manifests can be dispatched.');
  const driver = find(O.drivers, m.driverId);
  if (norm(signedBy) !== norm(driver?.name)) return invalid(`The assigned driver (${driver?.name}) must sign.`);
  Object.assign(m, { status: 'Dispatched', dispatchedAt: nowIso(), signedBy: driver.name });
  const r = find(db.routes, m.routeId);
  if (r) r.status = 'Dispatched';
  const onVan = db.dcParcels.filter((p) => p.route === m.routeId && p.status === 'On van');
  onVan.forEach((p) => {
    p.status = 'Dispatched';
    if (p.destination === O.RETAIL_POINT.name && !find(db.rpParcels, p.id)) {
      db.rpParcels.unshift({ id: p.id, orderId: p.orderId, customer: p.customer?.name ?? 'Customer', phone: p.customer?.phone ?? '', items: 1, status: 'On the way', manifest: m.id, pin: mockPin(p.id), qr: `MTFQR-${p.orderId.replace('MTF-', '')}` });
    }
    if (driver.id === O.DRIVER.id && p.destination.startsWith('Home') && !find(db.stops, p.id, 'parcel')) {
      db.stops.push({ stop: db.stops.length + 1, parcel: p.id, orderId: p.orderId, recipient: p.customer?.name ?? 'Customer', phone: p.customer?.phone ?? '', address: p.customer?.address ?? 'See the order', instructions: '', window: '15:00–18:00', status: 'Out for delivery', route: m.routeId });
    }
  });
  if (driver.id === O.DRIVER.id) {
    const added = onVan.filter((p) => p.destination.startsWith('Home')).length;
    if (added) db.notifications.unshift({ id: next('SN'), at: nowIso(), icon: 'route', title: `Route ${m.routeId} added`, body: `${added} stop${added > 1 ? 's' : ''} added to today's list.`, link: '/delivery', read: false });
  }
  event(DCL, 'Van dispatched', m.id, `${m.parcels} parcels, driver ${driver.name}`, 'Pieter Swart');
  return done(clone(m));
}

export const getDcReturns = () => done(db.dcReturns);

/** Records the inspection grade. Where it goes next depends on who fulfilled the order and the grade. */
export function inspectReturn(id, { grade, note }) {
  const r = find(db.dcReturns, id);
  if (!r || r.status !== 'Received at DC') return invalid('Only returns received at the DC can be inspected.');
  if (!O.RETURN_GRADES.includes(grade)) return invalid('Choose a condition grade.');
  if (!note?.trim()) return invalid('Describe what you found.');
  const faulty = /^[CD]/.test(grade);
  const destination = r.fulfilment === 'warehouse' ? `Gauteng Warehouse${faulty ? ' (vendor claim)' : ''}` : `Back to ${r.vendorId.replace(/-/g, ' ')}`;
  Object.assign(r, { status: 'Inspected', grade, note: note.trim(), destination, inspectedAt: nowIso(), inspectedBy: 'Andile Zwane' });
  event(DCL, 'Return inspected', r.id, grade, 'Andile Zwane');
  return done(clone(r));
}

export function sendReturnOn(id) {
  const r = find(db.dcReturns, id);
  if (!r || r.status !== 'Inspected') return invalid('Inspect the return first.');
  r.status = r.destination.startsWith('Gauteng') ? 'Sent to warehouse' : 'Sent to vendor';
  const prod = r.productId ? productById[r.productId] : null;
  if (r.status === 'Sent to warehouse' && prod && !db.quarantine.some((q) => q.returnId === r.id)) {
    db.quarantine.unshift({ id: next('QTN'), returnId: r.id, productId: r.productId, sku: prod.sku, name: prod.name, vendorId: prod.vendorId, grade: r.grade, note: r.note ?? '', disposition: null, receivedAt: nowIso() });
    event(WH, 'Return arrived', r.id, `${prod.name}, grade ${r.grade}`, WH_USER);
  }
  event(DCL, r.status, r.id, r.destination, 'Andile Zwane');
  return done(clone(r));
}

export const getDiscrepancies = () => done(db.discrepancies);

export function logDiscrepancy({ parcel, manifest, type, severity, note }) {
  if (!/^MTF-(TRK|RTN)-\d+$/.test(norm(parcel))) return invalid('Scan or type the parcel number (MTF-TRK-…).');
  if (!O.DISCREPANCY_TYPES.includes(type)) return invalid('Choose what is wrong.');
  if (!note?.trim() || note.trim().length < 5) return invalid('Describe the problem.');
  const d = { id: next('DSC'), parcel: norm(parcel), manifest: manifest?.trim() || '—', type, severity: severity || 'Normal', status: 'Open', note: note.trim(), at: nowIso(), by: DC_USER };
  db.discrepancies.unshift(d);
  event(DCL, 'Discrepancy logged', d.id, `${d.type} · ${d.parcel}`, DC_USER);
  return done(d);
}

export function updateDiscrepancy(id, { status, resolution }) {
  const d = find(db.discrepancies, id);
  if (!d) return invalid('Report not found.');
  if (status === 'Resolved' && (!resolution?.trim() || resolution.trim().length < 5)) return invalid('Say how it was resolved.');
  Object.assign(d, { status, resolution: resolution?.trim() || d.resolution });
  event(DCL, `Discrepancy ${status.toLowerCase()}`, d.id, resolution ?? '', 'Lerato Mokoena');
  return done(clone(d));
}

export function getDcReport() {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(NOW - (13 - i) * DAY);
    return { label: d.toLocaleDateString('en-ZA', { day: 'numeric', timeZone: 'Africa/Johannesburg' }), detail: d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Johannesburg' }), value: 140 + ((i * 53) % 61) - (i % 7 === 6 ? 70 : 0) };
  });
  const byType = O.DISCREPANCY_TYPES.map((t) => ({ type: t, count: db.discrepancies.filter((d) => d.type === t).length }));
  return done({
    sorted: days,
    byType,
    kpis: {
      received: db.dcParcels.filter((p) => p.status !== 'Expected').length,
      dispatched: db.dcManifests.filter((m) => m.status !== 'Sealed').reduce((s, m) => s + m.parcels, 0),
      openDiscrepancies: db.discrepancies.filter((d) => d.status !== 'Resolved').length,
      returnsInspected: db.dcReturns.filter((r) => r.status !== 'Received at DC' && r.status !== 'In transit to DC').length,
    },
  });
}

// ============================================================ Retail Point (RP-04)

const RP = 'RP-04';
const RP_USER = 'Ahmed Patel';
const holdDay = (p) => Math.floor((Date.now() - new Date(p.readyAt).getTime()) / DAY) + 1;
const publicParcel = ({ pin: _pin, qr: _qr, ...p }) => ({ ...p, ...(p.readyAt ? { holdDay: holdDay(p), expiresAt: new Date(new Date(p.readyAt).getTime() + O.HOLD_DAYS * DAY).toISOString() } : {}) });

export function getRpDashboard() {
  const ready = db.rpParcels.filter((p) => p.status === 'Ready for collection');
  const todayTx = db.rpTx.filter((t) => Date.now() - new Date(t.at).getTime() < DAY);
  const shelfLimit = O.RETAIL_POINT.capacity;
  const network = adminRetailPoints.find((r) => r.id === RP);
  return done({
    branch: { ...O.RETAIL_POINT, hours: network?.hours ?? 'Mon–Sat 08:00–18:00' },
    stats: {
      onTheWay: db.rpParcels.filter((p) => p.status === 'On the way').length,
      ready: ready.length,
      expiring: ready.filter((p) => holdDay(p) >= 6).length,
      outgoing: db.rpOutgoing.filter((o) => o.status === 'Waiting for DC driver').length,
      collectedToday: todayTx.filter((t) => t.type === 'Collected').length,
      earnedToday: todayTx.reduce((s, t) => s + t.commission, 0),
      shelf: { used: ready.length, limit: shelfLimit },
    },
    activity: db.rpTx.slice(0, 6),
  });
}

export const getRpParcels = () => done(db.rpParcels.map(publicParcel));

/** Books a parcel in from the DC van and puts it on a free shelf. The customer is notified (day 1 reminder). */
export function checkInParcel(code) {
  const p = db.rpParcels.find((x) => x.id === norm(code));
  if (!p) return invalid(`${norm(code)} is not on today's delivery to this branch.`);
  if (p.status !== 'On the way') return invalid(`${p.id} is already checked in (${p.status.toLowerCase()}).`);
  const used = new Set(db.rpParcels.filter((x) => x.shelf).map((x) => x.shelf));
  let n = 1;
  while (used.has(`S-${String(n).padStart(2, '0')}`)) n += 1;
  Object.assign(p, { status: 'Ready for collection', shelf: `S-${String(n).padStart(2, '0')}`, readyAt: nowIso(), remindersSent: [1] });
  track(p.id, 'At Retail Point');
  db.rpTx.unshift({ id: next('TX'), at: nowIso(), type: 'Parcel received', ref: p.id, staff: RP_USER, commission: 0 });
  event(RP, 'Checked in', p.id, `shelf ${p.shelf}`, RP_USER);
  return done(publicParcel(p), 150);
}

export function resendCollectionNotice(id) {
  const p = find(db.rpParcels, id);
  if (!p || p.status !== 'Ready for collection') return invalid('Only parcels waiting for collection.');
  return done({ to: p.phone }, 300);
}

/** Finds a parcel at the counter by tracking number, order number or the customer's QR code. */
export function lookupCollection(code) {
  const c = norm(code);
  const p = db.rpParcels.find((x) => x.id === c || x.orderId === c || x.qr === c);
  if (!p) return invalid('No parcel at this branch matches that code.');
  if (p.status === 'Collected by customer') return invalid(`Already collected ${new Date(p.collectedAt).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' })}.`);
  if (p.status !== 'Ready for collection') return invalid(`This parcel is not ready yet (${p.status.toLowerCase()}).`);
  if (holdDay(p) > O.HOLD_DAYS) return invalid('The 7-day hold has ended. This parcel must go back to the DC.');
  return done({ ...publicParcel(p), viaQr: p.qr === c }, 200);
}

const verified = new Map();

/** Dev builds only: the customer's PIN and QR for a parcel, so the collection flow can be tested. */
export function devCollectionCodes(id) {
  if (!import.meta.env.DEV) return null;
  const p = find(db.rpParcels, id);
  return p ? { pin: p.pin, qr: p.qr } : null;
}

/**
 * Checks the customer's collection PIN or QR code. The parcel cannot be handed over
 * without a successful check (planning doc 2.6), so completion needs this token.
 */
export function verifyCollection(id, { method, code }) {
  const p = find(db.rpParcels, id);
  if (!p || p.status !== 'Ready for collection') return invalid('This parcel is not waiting for collection.');
  const ok = method === 'QR' ? norm(code) === p.qr : String(code).trim() === p.pin;
  if (!ok) {
    p.failedChecks = (p.failedChecks ?? 0) + 1;
    event(RP, 'Failed collection check', p.id, method, RP_USER);
    return invalid(method === 'QR' ? 'That QR code is not for this parcel.' : 'Wrong PIN. Ask the customer to check the latest SMS or email.');
  }
  const token = `${p.id}:${Date.now()}`;
  verified.set(p.id, { token, method });
  return done({ token, method }, 250);
}

export function completeCollection(id, token, { idChecked }) {
  const p = find(db.rpParcels, id);
  const check = verified.get(id);
  if (!p || !token || check?.token !== token) return invalid('Verify the PIN or QR code first.');
  if (!idChecked) return invalid('Confirm you checked the person collecting.');
  verified.delete(id);
  Object.assign(p, { status: 'Collected by customer', collectedAt: nowIso(), collectedBy: RP_USER, method: check.method, shelf: null });
  track(p.id, 'Collected by customer');
  db.rpTx.unshift({ id: next('TX'), at: nowIso(), type: 'Collected', ref: p.orderId, staff: RP_USER, commission: O.RP_COMMISSION });
  event(RP, 'Collected', p.orderId, `${check.method} verified`, RP_USER);
  return done(publicParcel(p));
}

/** Expired holds go back to the DC; they join the outgoing list. */
export function returnExpiredToDc(id) {
  const p = find(db.rpParcels, id);
  if (!p || p.status !== 'Ready for collection' || holdDay(p) <= O.HOLD_DAYS) return invalid('Only parcels past the 7-day hold can be sent back.');
  Object.assign(p, { status: 'Hold expired', shelf: null });
  track(p.id, 'Hold expired');
  db.rpOutgoing.unshift({ id: p.id, type: 'Hold expired', ref: p.orderId, description: `Not collected by ${p.customer}`, status: 'Waiting for DC driver', since: nowIso() });
  event(RP, 'Hold expired', p.id, 'to outgoing', RP_USER);
  return done(true);
}

export const getRpOutgoing = () => done(db.rpOutgoing);

/** Hands outgoing parcels to the DC driver, who must be named on the handover. */
export function handOverOutgoing(ids, driver) {
  if (!ids.length) return invalid('Choose the parcels you are handing over.');
  if (!driver) return invalid('Choose the driver collecting them.');
  const list = db.rpOutgoing.filter((o) => ids.includes(o.id) && o.status === 'Waiting for DC driver');
  list.forEach((o) => Object.assign(o, { status: 'Handed to DC driver', handedTo: driver, handedAt: nowIso() }));
  const loadId = 'RTN-RP04-1218';
  let load = find(db.linehauls, loadId);
  if (!load || load.status === 'Closed') {
    load = { id: loadId, origin: `${O.RETAIL_POINT.name} (returns)`, type: 'Returns', bay: 'Returns cage', expected: 0, received: 0, status: 'On the way', eta: new Date(Date.now() + 3 * 3600000).toISOString() };
    db.linehauls = db.linehauls.filter((l) => l.id !== loadId);
    db.linehauls.unshift(load);
  }
  load.expected += list.length;
  load.status = 'On the way';
  list.forEach((o) => {
    if (db.dcReturns.some((r) => r.parcel === o.id)) return;
    const prod = o.productId ? productById[o.productId] : null;
    db.dcReturns.unshift({
      id: o.type === 'Return' ? o.ref : `UNC-${o.ref.replace('MTF-', '')}`,
      parcel: o.id,
      from: O.RETAIL_POINT.name,
      productId: o.productId ?? null,
      name: prod?.name ?? `Uncollected parcel (${o.ref})`,
      vendorId: prod?.vendorId ?? null,
      fulfilment: !prod || O.WAREHOUSE_VENDORS.includes(prod.vendorId) ? 'warehouse' : 'vendor',
      reason: o.reason ?? 'Not collected within the 7-day hold',
      status: 'In transit to DC',
      grade: null,
      destination: null,
      inbound: loadId,
    });
    track(o.id, 'Returning to DC');
  });
  event(RP, 'Handed to DC', list.map((o) => o.id).join(', '), driver, RP_USER);
  return done({ count: list.length });
}

/** Looks up an authorised return by the customer's return code. Unauthorised returns are refused. */
export function lookupReturn(code) {
  const r = db.rpReturns.find((x) => x.code === norm(code) || x.returnId === norm(code));
  if (!r) return invalid('No authorised return with that code. The customer must request the return online first.');
  if (r.acceptedAt) return invalid(`Already accepted (receipt ${r.receipt}).`);
  return done(r, 200);
}

export function acceptReturn(code, { condition, note }) {
  const r = db.rpReturns.find((x) => x.code === norm(code));
  if (!r || r.acceptedAt) return invalid('This return cannot be accepted.');
  if (!O.RETURN_CONDITIONS.includes(condition)) return invalid('Record the condition of the item.');
  Object.assign(r, { acceptedAt: nowIso(), condition, note: note?.trim() || null, receipt: `RCPT-${r.returnId.replace('RET-', '')}-${String(db.seq++).slice(-3)}`, parcel: `MTF-RTN-${r.returnId.replace('RET-', '')}` });
  db.rpOutgoing.unshift({ id: r.parcel, type: 'Return', ref: r.returnId, productId: r.productId, reason: r.reason, description: `${r.name} · condition: ${condition.toLowerCase()}`, status: 'Waiting for DC driver', since: nowIso() });
  db.rpTx.unshift({ id: next('TX'), at: nowIso(), type: 'Return accepted', ref: r.returnId, staff: RP_USER, commission: O.RP_COMMISSION });
  event(RP, 'Return accepted', r.returnId, condition, RP_USER);
  return done(clone(r));
}

export const getRpTransactions = () => done(db.rpTx);

export function getRpWallet() {
  const statements = O.rpStatements.map((s, i) => {
    const extra = i === 0 ? db.rpTx.filter((t) => t.commission && !O.rpTransactions.some((x) => x.id === t.id)) : [];
    const collections = s.collections + extra.filter((t) => t.type === 'Collected').length;
    const returns = s.returns + extra.filter((t) => t.type === 'Return accepted').length;
    return { ...s, collections, returns, amount: (collections + returns) * O.RP_COMMISSION };
  });
  return done({ rate: O.RP_COMMISSION, statements, monthToDate: statements[0].amount });
}

// ============================================================ delivery partner (DP-01)

/** The driver and today's routes (a second run is added when the DC dispatches another van to them). */
export function getDriver() {
  const ids = [...new Set([O.DRIVER.route, ...db.stops.map((s) => s.route).filter(Boolean)])];
  const zones = ids.map((id) => find(db.routes, id)?.name.replace(/^Home: /, '') ?? id);
  return done({ ...O.DRIVER, route: ids.join(' + '), zone: zones.join(' + ') }, 100);
}
export const getStops = () => done(db.stops);
export const getStop = (parcel) => {
  const s = find(db.stops, parcel, 'parcel');
  return s ? done(s, 150) : fail('Stop not found.', 404);
};

/** Scans the parcel at the door; it must match the stop. */
export function scanAtDoor(parcel, code) {
  const s = find(db.stops, parcel, 'parcel');
  if (!s || s.status !== 'Out for delivery') return invalid('This stop is not open.');
  if (norm(code) !== s.parcel) return invalid(`Wrong parcel. This stop needs ${s.parcel}.`);
  s.scannedAt = nowIso();
  return done(clone(s), 150);
}

/** Proof of delivery: scan, recipient name, signature and photo, with date, time and location. */
export function submitProofOfDelivery(parcel, { receivedBy, signature, photo, location }) {
  const s = find(db.stops, parcel, 'parcel');
  if (!s || s.status !== 'Out for delivery') return invalid('This stop is not open.');
  if (!s.scannedAt) return invalid('Scan the parcel first.');
  if (!receivedBy?.trim()) return invalid('Enter who received the parcel.');
  if (!signature) return invalid('Ask the recipient to sign.');
  if (!photo) return invalid('Take a photo of the parcel at the door.');
  track(s.parcel, 'Delivered');
  Object.assign(s, { status: 'Delivered', deliveredAt: nowIso(), pod: { receivedBy: receivedBy.trim(), location: location ?? 'Not available', photoName: photo } });
  db.earnings.unshift({ id: next('DE'), at: nowIso(), description: `Delivery · ${s.parcel}`, status: 'Pending', amount: O.DRIVER_RATE_PLACEHOLDER });
  return done(clone(s));
}

export function reportFailedDelivery(parcel, { reason, note, photo }) {
  const s = find(db.stops, parcel, 'parcel');
  if (!s || s.status !== 'Out for delivery') return invalid('This stop is not open.');
  if (!O.FAILED_REASONS.includes(reason)) return invalid('Choose a reason.');
  if (reason !== 'Customer not home' && !note?.trim()) return invalid('Add a short note for support.');
  track(s.parcel, 'Failed attempt');
  Object.assign(s, { status: 'Failed attempt', failedAt: nowIso(), failure: { reason, note: note?.trim() || null, photoName: photo ?? null } });
  return done(clone(s));
}

export function getDriverWallet() {
  const sum = (st) => db.earnings.filter((e) => e.status === st).reduce((s, e) => s + e.amount, 0);
  return done({ available: sum('Available'), pending: sum('Pending'), entries: db.earnings, rate: O.DRIVER_RATE_PLACEHOLDER });
}

// ============================================================ shared staff account

export const getStaffProfile = () => done(db.profile);

export function updateStaffProfile({ name, phone }) {
  if (!name?.trim() || name.trim().length < 3) return invalid('Enter your full name.');
  if (!/^\+27\s?\d{2}\s?\d{3}\s?\d{4}$/.test(phone?.trim() ?? '')) return invalid('Use a South African number, for example +27 82 555 0144.');
  Object.assign(db.profile, { name: name.trim(), phone: phone.trim() });
  return done(clone(db.profile));
}

export function changeStaffPassword({ current, next: nextPw }) {
  if (!current) return invalid('Enter your current password.');
  if (!nextPw || nextPw.length < 10 || !/\d/.test(nextPw) || !/[A-Za-z]/.test(nextPw)) return invalid('Use at least 10 characters with letters and numbers.');
  if (nextPw === current) return invalid('Choose a password you have not used before.');
  db.profile.lastPasswordChange = nowIso().slice(0, 10);
  return done(true, 500);
}

/** Two-factor setup. In the mock any 6-digit code is accepted. TODO: verify a real TOTP code server-side. */
export function setStaffTwoFactor(enabled, code) {
  if (enabled && !/^\d{6}$/.test(code ?? '')) return invalid('Enter the 6-digit code from your authenticator app.');
  db.profile.twoFactor = enabled;
  return done(clone(db.profile), 400);
}

export const getStaffNotifications = () => done(db.notifications);
export function markStaffNotifications(ids) {
  db.notifications.forEach((n) => { if (!ids || ids.includes(n.id)) n.read = true; });
  return done(db.notifications, 100);
}

const PORTAL_BY_ROLE = { 'super-admin': '/admin', 'marketplace-admin': '/admin', 'finance-admin': '/admin', 'warehouse-manager': '/warehouse', 'dc-manager': '/dc', 'retail-point-operator': '/retail-point', 'delivery-partner': '/delivery' };
const staffAccounts = () => [...adminStaff, { email: O.staffSession.email, role: 'delivery-partner', status: 'Active' }];

/**
 * Staff sign-in, step 1: email + password. Every staff account needs a second step.
 * TODO: Replace with real API (POST /staff/login), rate-limited with lockout. The mock accepts any password.
 */
export function staffSignIn(email, password) {
  if (!/^\S+@\S+\.\S+$/.test(email ?? '')) return invalid('Enter your work email.');
  if (!password) return invalid('Enter your password.');
  const acct = staffAccounts().find((s) => s.email.toLowerCase() === email.trim().toLowerCase());
  if (!acct || acct.status !== 'Active') return fail('Email or password is incorrect.', 401, 600);
  return done({ challenge: 'code', email: acct.email }, 500);
}

/** Step 2: the 6-digit code (any 6 digits in the mock). Sends staff to their own portal by role. */
export function staffVerifyCode(email, code) {
  if (!/^\d{6}$/.test(code ?? '')) return invalid('Enter the 6-digit code.');
  const acct = staffAccounts().find((s) => s.email === email);
  return done({ redirect: PORTAL_BY_ROLE[acct?.role] ?? '/admin' }, 400);
}
