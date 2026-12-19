/**
 * Mock data for the operations portals: Gauteng Warehouse (WH-GP-01), Johannesburg DC
 * (DC-GP-01), Rosebank Corner Store Retail Point (RP-04) and driver Thabo Sithole (DP-01).
 * All names and references are fictional. Rules follow docs/BUILD_PLAN.md Module 3.
 * TODO: Replace with real API data (see services/opsApi.js).
 */
import { products } from './mockProducts';

const NOW = new Date('2026-12-18T10:00:00+02:00').getTime();
const hoursAgo = (h) => new Date(NOW - h * 3600000).toISOString();
const hoursAhead = (h) => new Date(NOW + h * 3600000).toISOString();
const P = Object.fromEntries(products.map((p) => [p.id, p]));

/** Retail Point hold period and reminder days (BUILD_PLAN Module 3). */
export const HOLD_DAYS = 7;
export const REMINDER_DAYS = [1, 4, 6];
export const RP_COMMISSION = 10;

// ================================================================ warehouse

export const WAREHOUSE = { id: 'WH-GP-01', name: 'Gauteng Warehouse', city: 'Midrand', manager: 'Johan Pretorius', docks: ['Dock 1', 'Dock 2', 'Dock 3'] };

/** Stock by bin. Products without a manufacturer barcode carry a Martify label (MTF-…). */
export const bins = [
  { bin: 'A-01-02', productId: 'klang-studio-anc-headphones', onHand: 42, reserved: 3, damaged: 1, receivedAt: hoursAgo(24 * 8) },
  { bin: 'A-01-03', productId: 'klang-headphone-stand-bundle', onHand: 7, reserved: 2, damaged: 0, receivedAt: hoursAgo(24 * 22) },
  { bin: 'B-04-01', productId: 'waffle-organic-cotton-throw', onHand: 36, reserved: 4, damaged: 0, receivedAt: hoursAgo(24 * 41) },
  { bin: 'B-04-02', productId: 'oak-tray-linen-set', onHand: 18, reserved: 1, damaged: 0, receivedAt: hoursAgo(24 * 63) },
  { bin: 'C-02-05', productId: 'precision-pour-over-kettle', onHand: 24, reserved: 2, damaged: 2, receivedAt: hoursAgo(24 * 12) },
  { bin: 'C-02-06', productId: 'walnut-coffee-station', onHand: 9, reserved: 0, damaged: 0, receivedAt: hoursAgo(24 * 30) },
].map((b) => ({ ...b, sku: P[b.productId].sku, name: P[b.productId].name, vendorId: P[b.productId].vendorId, barcode: P[b.productId].barcode ?? `MTF-${P[b.productId].sku}`, lowAt: 8 }));

export const asns = [
  { id: 'ASN-2026-0418', vendorId: 'klang-audio-lab', vendor: 'Klang Audio Lab', expectedAt: '2026-12-19', dock: 'Dock 2', status: 'Booked', lines: [{ productId: 'klang-headphone-stand-bundle', expected: 20 }] },
  { id: 'ASN-2026-0421', vendorId: 'hearth-and-brew', vendor: 'Hearth & Brew', expectedAt: '2026-12-18', dock: 'Dock 1', status: 'Arrived', lines: [{ productId: 'precision-pour-over-kettle', expected: 30 }, { productId: 'walnut-coffee-station', expected: 12 }] },
  { id: 'ASN-2026-0423', vendorId: 'loom-and-loom', vendor: 'Loom & Loom', expectedAt: '2026-12-18', dock: 'Dock 3', status: 'Arrived', lines: [{ productId: 'waffle-organic-cotton-throw', expected: 24 }] },
  { id: 'ASN-2026-0392', vendorId: 'klang-audio-lab', vendor: 'Klang Audio Lab', expectedAt: '2026-12-10', dock: 'Dock 2', status: 'Received', lines: [{ productId: 'klang-studio-anc-headphones', expected: 50, received: 50, damaged: 0 }] },
  { id: 'ASN-2026-0377', vendorId: 'klang-audio-lab', vendor: 'Klang Audio Lab', expectedAt: '2026-12-01', dock: 'Dock 1', status: 'Received with issues', lines: [{ productId: 'klang-studio-anc-headphones', expected: 30, received: 28, damaged: 2 }] },
].map((a) => ({ ...a, lines: a.lines.map((l) => ({ received: 0, damaged: 0, ...l, sku: P[l.productId].sku, name: P[l.productId].name, barcode: P[l.productId].barcode ?? `MTF-${P[l.productId].sku}` })) }));

/** Warehouse-fulfilled orders waiting for stock allocation, picking and packing. */
const whOrder = (id, productId, qty, channel, destination, status, extra = {}) => ({ id, productId, sku: P[productId].sku, name: P[productId].name, qty, channel, destination, status, placedAt: hoursAgo(extra.age ?? 3), customer: CUSTOMERS[id], ...extra });

/** Who each order goes to. Home deliveries carry the address the driver needs. */
const CUSTOMERS = {
  'MTF-89536-A': { name: 'Lindiwe Khumalo', phone: '+27 82 ••• 6630' },
  'MTF-89529-B': { name: 'Johan Steyn', phone: '+27 83 ••• 4471', address: '7 Hendrik Verwoerd Dr, Centurion' },
  'MTF-89522-A': { name: 'Priya Govender', phone: '+27 76 ••• 2290' },
  'MTF-89515-A': { name: 'Grace Molefe', phone: '+27 72 ••• 8814', address: '19 Hill St, Ferndale, Randburg' },
  'MTF-89508-C': { name: 'Neo Masilela', phone: '+27 81 ••• 0175' },
  'MTF-89501-A': { name: 'Thandi Zulu', phone: '+27 82 ••• 4410' },
  'MTF-89494-B': { name: 'Willem du Plessis', phone: '+27 84 ••• 3356', address: '42 Duncan St, Hatfield, Pretoria' },
  'MTF-89487-A': { name: 'Kagiso Mabena', phone: '+27 73 ••• 9902' },
  'MTF-89480-A': { name: 'Sipho Ndlovu', phone: '+27 71 ••• 5528', address: '1123 Vilakazi St, Orlando West, Soweto' },
  'MTF-89473-A': { name: 'Ruan Botha', phone: '+27 83 ••• 1182' },
};
export const fulfilmentOrders = [
  whOrder('MTF-89536-A', 'klang-studio-anc-headphones', 1, 'Retail Point', 'Rosebank Corner Store', 'Awaiting allocation', { age: 1 }),
  whOrder('MTF-89529-B', 'precision-pour-over-kettle', 2, 'Home delivery', 'Centurion', 'Awaiting allocation', { age: 2 }),
  whOrder('MTF-89522-A', 'klang-headphone-stand-bundle', 3, 'Retail Point', 'Sandton Gadget Hub', 'Awaiting allocation', { age: 2.5 }),
  whOrder('MTF-89515-A', 'waffle-organic-cotton-throw', 1, 'Home delivery', 'Randburg', 'Picking', { age: 4, bin: 'B-04-01', tote: 'T-14' }),
  whOrder('MTF-89508-C', 'klang-studio-anc-headphones', 2, 'Retail Point', 'Midrand Mall Parcels', 'Picking', { age: 4.5, bin: 'A-01-02', tote: 'T-14' }),
  whOrder('MTF-89501-A', 'oak-tray-linen-set', 1, 'Retail Point', 'Rosebank Corner Store', 'Picking', { age: 5, bin: 'B-04-02', tote: 'T-16' }),
  whOrder('MTF-89494-B', 'walnut-coffee-station', 1, 'Home delivery', 'Pretoria', 'Picked', { age: 6, bin: 'C-02-06', tote: 'T-18' }),
  whOrder('MTF-89487-A', 'precision-pour-over-kettle', 1, 'Retail Point', 'Hatfield Campus Corner', 'Picked', { age: 6.5, bin: 'C-02-05', tote: 'T-18' }),
  whOrder('MTF-89480-A', 'klang-studio-anc-headphones', 1, 'Home delivery', 'Soweto', 'Packed', { age: 8, parcelId: 'MTF-TRK-700301', weightKg: 0.9 }),
  whOrder('MTF-89473-A', 'waffle-organic-cotton-throw', 2, 'Retail Point', 'Rosebank Corner Store', 'Packed', { age: 9, parcelId: 'MTF-TRK-700292', weightKg: 1.8 }),
];

export const CARTONS = [
  { id: 'S', label: 'Small mailer box (30 × 22 × 8 cm)', maxKg: 2 },
  { id: 'M', label: 'Medium box (40 × 30 × 20 cm)', maxKg: 8 },
  { id: 'L', label: 'Large box (60 × 40 × 40 cm)', maxKg: 20 },
  { id: 'XL', label: 'Oversize (home delivery only)', maxKg: 50 },
];

export const outboundManifests = [
  { id: 'MAN-WH-1218-02', to: 'Johannesburg DC', driver: 'Moses Kekana (Shipday)', bay: 'Bay 1', cutoff: hoursAhead(5), status: 'Loading', parcels: ['MTF-TRK-700301', 'MTF-TRK-700292'] },
  { id: 'MAN-WH-1218-01', to: 'Johannesburg DC', driver: 'Thabo Sithole (Shipday)', bay: 'Bay 2', cutoff: hoursAgo(1), status: 'Dispatched', parcels: [...Array.from({ length: 29 }, (_, i) => `MTF-TRK-7002${String(i).padStart(2, '0')}`), 'MTF-TRK-700234', 'MTF-TRK-700237', 'MTF-TRK-700238', 'MTF-TRK-700239', 'MTF-TRK-700241'], dispatchedAt: hoursAgo(1.2) },
  { id: 'MAN-WH-1217-02', to: 'Johannesburg DC', driver: 'Moses Kekana (Shipday)', bay: 'Bay 1', cutoff: hoursAgo(19), status: 'Received at DC', parcels: Array.from({ length: 41 }, (_, i) => `MTF-TRK-7001${String(i).padStart(2, '0')}`), dispatchedAt: hoursAgo(19.5) },
];

/** Returned items sent back to the warehouse after DC inspection. */
export const quarantine = [
  { id: 'QTN-0091', returnId: 'RET-4109', productId: 'klang-studio-anc-headphones', grade: 'A · Unopened', note: 'Seal intact', disposition: null, receivedAt: hoursAgo(20) },
  { id: 'QTN-0090', returnId: 'RET-4098', productId: 'precision-pour-over-kettle', grade: 'C · Faulty', note: 'Does not heat. Vendor claim.', disposition: null, receivedAt: hoursAgo(26) },
  { id: 'QTN-0088', returnId: null, productId: 'klang-studio-anc-headphones', grade: 'D · Damaged in storage', note: 'Crushed carton, found in cycle count', disposition: null, receivedAt: hoursAgo(50) },
  { id: 'QTN-0084', returnId: 'RET-4071', productId: 'waffle-organic-cotton-throw', grade: 'B · Opened, as new', note: 'Repacked', disposition: 'Restocked', receivedAt: hoursAgo(120) },
].map((q) => ({ ...q, sku: P[q.productId].sku, name: P[q.productId].name, vendorId: P[q.productId].vendorId }));

export const ADJUSTMENT_REASONS = ['Cycle count correction', 'Damaged in storage', 'Found stock', 'Vendor collected stock', 'Write-off (expired or obsolete)'];
export const adjustments = [
  { id: 'ADJ-0312', bin: 'A-01-02', productId: 'klang-studio-anc-headphones', delta: -2, reason: 'Damaged in storage', by: 'Johan Pretorius', at: hoursAgo(50) },
  { id: 'ADJ-0309', bin: 'B-04-01', productId: 'waffle-organic-cotton-throw', delta: 1, reason: 'Found stock', by: 'Johan Pretorius', at: hoursAgo(96) },
  { id: 'ADJ-0301', bin: 'C-02-05', productId: 'precision-pour-over-kettle', delta: -1, reason: 'Cycle count correction', by: 'Johan Pretorius', at: hoursAgo(170) },
].map((a) => ({ ...a, sku: P[a.productId].sku, name: P[a.productId].name }));

/**
 * Stock transfers between provincial warehouses. Managers request, administrators approve,
 * and stock is available at the destination only after receipt is confirmed.
 * Other provinces open later, so these are test records.
 */
export const transfers = [
  { id: 'TRF-0007', from: 'WH-GP-01', to: 'WH-WC-01 (test)', productId: 'klang-studio-anc-headphones', qty: 10, requestedBy: 'Johan Pretorius', status: 'Awaiting admin approval', requestedAt: hoursAgo(5) },
  { id: 'TRF-0006', from: 'WH-WC-01 (test)', to: 'WH-GP-01', productId: 'walnut-coffee-station', qty: 4, requestedBy: 'Test user', status: 'In transit', requestedAt: hoursAgo(90), dispatchedAt: hoursAgo(40), eta: hoursAhead(2) },
  { id: 'TRF-0004', from: 'WH-GP-01', to: 'WH-WC-01 (test)', productId: 'precision-pour-over-kettle', qty: 6, requestedBy: 'Johan Pretorius', status: 'Approved', requestedAt: hoursAgo(30), approvedBy: 'Dana Keller' },
  { id: 'TRF-0005', from: 'WH-GP-01', to: 'WH-WC-01 (test)', productId: 'waffle-organic-cotton-throw', qty: 12, requestedBy: 'Johan Pretorius', status: 'In transit', requestedAt: hoursAgo(72), dispatchedAt: hoursAgo(48), eta: hoursAhead(20) },
  { id: 'TRF-0003', from: 'WH-WC-01 (test)', to: 'WH-GP-01', productId: 'oak-tray-linen-set', qty: 6, requestedBy: 'Test user', status: 'Received', requestedAt: hoursAgo(300), dispatchedAt: hoursAgo(260), receivedAt: hoursAgo(210) },
].map((t) => ({ ...t, sku: P[t.productId].sku, name: P[t.productId].name }));

// ================================================================ staff rosters

export const rosters = {
  warehouse: [
    { id: 'WS-01', name: 'Johan Pretorius', role: 'Warehouse Manager', zone: 'All zones', shift: '07:00–16:00', status: 'On shift' },
    { id: 'WS-02', name: 'Palesa Mokoena', role: 'Receiving', zone: 'Docks 1–3', shift: '07:00–16:00', status: 'On shift' },
    { id: 'WS-03', name: 'Tumelo Radebe', role: 'Picker', zone: 'Zones A–B', shift: '07:00–16:00', status: 'On shift' },
    { id: 'WS-04', name: 'Chantel Smit', role: 'Picker', zone: 'Zone C', shift: '12:00–21:00', status: 'Starts 12:00' },
    { id: 'WS-05', name: 'Bheki Ngcobo', role: 'Packer', zone: 'Pack station 2', shift: '07:00–16:00', status: 'On break' },
    { id: 'WS-06', name: 'Yusuf Ebrahim', role: 'Dispatch', zone: 'Bays 1–2', shift: '12:00–21:00', status: 'Off today' },
  ],
  dc: [
    { id: 'DS-01', name: 'Lerato Mokoena', role: 'DC Manager', zone: 'All stations', shift: '06:00–15:00', status: 'On shift' },
    { id: 'DS-02', name: 'Sifiso Khoza', role: 'Inbound scanner', zone: 'Inbound bay A', shift: '06:00–15:00', status: 'On shift' },
    { id: 'DS-03', name: 'Michelle Daniels', role: 'Sorter', zone: 'Chutes 1–4', shift: '06:00–15:00', status: 'On shift' },
    { id: 'DS-04', name: 'Andile Zwane', role: 'Returns inspector', zone: 'Returns cage', shift: '09:00–18:00', status: 'On shift' },
    { id: 'DS-05', name: 'Pieter Swart', role: 'Dispatch', zone: 'Van bays', shift: '12:00–21:00', status: 'Starts 12:00' },
  ],
  retail: [
    { id: 'RS-01', name: 'Ahmed Patel', role: 'Retail Point Operator', zone: 'Counter', shift: 'Mon–Sat 08:00–18:00', status: 'On shift' },
    { id: 'RS-02', name: 'Zinhle Mthethwa', role: 'Desk clerk', zone: 'Counter', shift: 'Mon–Fri 12:00–18:00', status: 'Starts 12:00' },
    { id: 'RS-03', name: 'Daniel Ferreira', role: 'Desk clerk', zone: 'Counter', shift: 'Sat–Sun', status: 'Off today' },
  ],
};

// ================================================================ distribution centre

export const DC = { id: 'DC-GP-01', name: 'Johannesburg DC', city: 'Germiston', manager: 'Lerato Mokoena' };

/** Sort destinations: one chute per Retail Point group and per home-delivery zone. */
export const chutes = [
  { id: 'CH-1', destination: 'Rosebank Corner Store', type: 'Retail Point', rpId: 'RP-04', capacity: 40, filled: 18 },
  { id: 'CH-2', destination: 'Sandton Gadget Hub', type: 'Retail Point', rpId: 'RP-11', capacity: 40, filled: 31 },
  { id: 'CH-3', destination: 'Midrand Mall Parcels', type: 'Retail Point', rpId: 'RP-29', capacity: 40, filled: 9 },
  { id: 'CH-4', destination: 'Pretoria & Centurion Retail Points', type: 'Retail Point', rpId: 'RP-21', capacity: 40, filled: 22 },
  { id: 'CH-5', destination: 'Home: Johannesburg North', type: 'Home delivery', capacity: 60, filled: 44 },
  { id: 'CH-6', destination: 'Home: Johannesburg Central & Soweto', type: 'Home delivery', capacity: 60, filled: 27 },
  { id: 'CH-7', destination: 'Home: Pretoria & Centurion', type: 'Home delivery', capacity: 60, filled: 12 },
  { id: 'CH-R', destination: 'Returns cage', type: 'Returns', capacity: 30, filled: 6 },
];

/**
 * Parcels at or heading to the DC. `chute` is set by the sort scan. Home parcels carry the
 * recipient and address the driver needs; Retail Point parcels carry the customer.
 */
export const dcParcels = [
  { id: 'MTF-TRK-700301', orderId: 'MTF-89480', destination: 'Home: Johannesburg Central & Soweto', inbound: 'MAN-WH-1218-02', status: 'Expected', weightKg: 0.9, customer: { name: 'Sipho Ndlovu', phone: '+27 71 ••• 5528', address: '1123 Vilakazi St, Orlando West, Soweto' } },
  { id: 'MTF-TRK-700292', orderId: 'MTF-89473', destination: 'Rosebank Corner Store', inbound: 'MAN-WH-1218-02', status: 'Expected', weightKg: 1.8, customer: { name: 'Ruan Botha', phone: '+27 83 ••• 1182' } },
  { id: 'MTF-TRK-700238', orderId: 'MTF-89452', destination: 'Rosebank Corner Store', inbound: 'MAN-WH-1218-01', status: 'Received at DC', weightKg: 0.7, customer: { name: 'Nomvula Shabalala', phone: '+27 82 ••• 7719' } },
  { id: 'MTF-TRK-700234', orderId: 'MTF-89448', destination: 'Sandton Gadget Hub', inbound: 'MAN-WH-1218-01', status: 'Received at DC', weightKg: 1.2, customer: { name: 'Lebo Moloi', phone: '+27 79 ••• 0042' } },
  { id: 'MTF-TRK-700239', orderId: 'MTF-89447', destination: 'Home: Johannesburg Central & Soweto', inbound: 'MAN-WH-1218-01', status: 'Received at DC', weightKg: 3.4, customer: { name: 'Bongani Mthembu', phone: '+27 72 ••• 6187', address: '31 Gold St, Newtown, Johannesburg' } },
  { id: 'MTF-TRK-700241', orderId: 'MTF-89443', destination: 'Rosebank Corner Store', inbound: 'MAN-WH-1218-01', status: 'Sorted', chute: 'CH-1', weightKg: 0.6, customer: { name: 'Yolanda Pillay', phone: '+27 83 ••• 2265' } },
  { id: 'MTF-TRK-700237', orderId: 'MTF-89439', destination: 'Home: Pretoria & Centurion', inbound: 'MAN-WH-1218-01', status: 'Sorted', chute: 'CH-7', weightKg: 2.2, customer: { name: 'Marius Venter', phone: '+27 82 ••• 9930', address: '88 Lynnwood Rd, Brooklyn, Pretoria' } },
  { id: 'MTF-TRK-700236', orderId: 'MTF-89442', destination: 'Rosebank Corner Store', inbound: 'MAN-WH-1217-02', status: 'Dispatched', chute: 'CH-1', route: 'RT-1218-RP-E', weightKg: 0.6, customer: { name: 'Thandi Zulu', phone: '+27 82 ••• 4410' } },
  ...[['700235', 'MTF-89445', 'Delivered'], ['700240', 'MTF-89398', 'Dispatched'], ['700244', 'MTF-89455', 'Dispatched'], ['700251', 'MTF-89462', 'Dispatched'], ['700258', 'MTF-89469', 'Dispatched']].map(([n, orderId, status]) => ({ id: `MTF-TRK-${n}`, orderId, destination: 'Home: Johannesburg North', inbound: 'MAN-WH-1217-02', status, chute: 'CH-5', route: 'RT-1218-HN', weightKg: 1.1 })),
];

export const linehauls = [
  { id: 'MAN-WH-1218-02', origin: 'Gauteng Warehouse', type: 'Warehouse', bay: 'Inbound A', expected: 2, received: 0, status: 'Loading at origin', eta: hoursAhead(5) },
  { id: 'MAN-WH-1218-01', origin: 'Gauteng Warehouse', type: 'Warehouse', bay: 'Inbound A', expected: 34, received: 34, status: 'Received', eta: hoursAgo(0.4) },
  { id: 'SHPD-55109421', origin: 'Klang Audio Lab (vendor collection)', type: 'Vendor', bay: 'Inbound B', expected: 1, received: 1, status: 'Received', eta: hoursAgo(18) },
  { id: 'SHPD-55109512', origin: 'Kiln & Meadow (vendor collection)', type: 'Vendor', bay: 'Inbound B', expected: 3, received: 0, status: 'On the way', eta: hoursAhead(1.5) },
  { id: 'RTN-RP04-1217', origin: 'Rosebank Corner Store (returns)', type: 'Returns', bay: 'Returns cage', expected: 2, received: 2, status: 'Received', eta: hoursAgo(16) },
];

export const routes = [
  { id: 'RT-1218-RP-E', name: 'Early run: Rosebank', chutes: [], driverId: 'DP-02', van: 'GP 44 KX', status: 'Dispatched' },
  { id: 'RT-1218-RP-A', name: 'Retail Points: Rosebank, Sandton, Midrand', chutes: ['CH-1', 'CH-2', 'CH-3'], driverId: 'DP-02', van: 'GP 44 KX', status: 'Planning' },
  { id: 'RT-1218-RP-B', name: 'Retail Points: Pretoria & Centurion', chutes: ['CH-4'], driverId: 'DP-03', van: 'GP 18 MT', status: 'Planning' },
  { id: 'RT-1218-HN', name: 'Home: Johannesburg North', chutes: ['CH-5'], driverId: 'DP-01', van: 'GP 72 LB', status: 'Dispatched' },
  { id: 'RT-1218-HC', name: 'Home: Johannesburg Central & Soweto', chutes: ['CH-6'], driverId: 'DP-04', van: 'GP 09 RW', status: 'Planning' },
  { id: 'RT-1218-HP', name: 'Home: Pretoria & Centurion', chutes: ['CH-7'], driverId: null, van: null, status: 'Planning' },
];

export const drivers = [
  { id: 'DP-01', name: 'Thabo Sithole', vehicle: 'Panel van' },
  { id: 'DP-02', name: 'Moses Kekana', vehicle: 'Motorbike' },
  { id: 'DP-03', name: 'Annerie Visser', vehicle: 'Bakkie' },
  { id: 'DP-04', name: 'Sibusiso Dube', vehicle: 'Panel van' },
];

export const dcManifests = [
  { id: 'MAN-DC-1218-HN', routeId: 'RT-1218-HN', driverId: 'DP-01', parcels: 44, status: 'Dispatched', sealNo: 'SEAL-30417', dispatchedAt: hoursAgo(2.5), signedBy: 'Thabo Sithole' },
  { id: 'MAN-DC-1218-RP-E', routeId: 'RT-1218-RP-E', driverId: 'DP-02', parcels: 1, status: 'Dispatched', sealNo: 'SEAL-30418', dispatchedAt: hoursAgo(1.5), signedBy: 'Moses Kekana' },
  { id: 'MAN-DC-1217-RPA', routeId: 'RT-1217-RP-A', driverId: 'DP-02', parcels: 52, status: 'Delivered', sealNo: 'SEAL-30390', dispatchedAt: hoursAgo(20), signedBy: 'Moses Kekana' },
  { id: 'MAN-DC-1217-HC', routeId: 'RT-1217-HC', driverId: 'DP-04', parcels: 38, status: 'Delivered', sealNo: 'SEAL-30391', dispatchedAt: hoursAgo(20), signedBy: 'Sibusiso Dube' },
];

/** Vendors whose stock Martify holds in the warehouse; other vendors ship their own orders. */
export const WAREHOUSE_VENDORS = ['klang-audio-lab', 'hearth-and-brew', 'loom-and-loom'];

/** Returns received at the DC for inspection (planning doc 2.11). */
export const dcReturns = [
  { id: 'RET-4109', parcel: 'MTF-RTN-4109', from: 'Rosebank Corner Store', productId: 'klang-studio-anc-headphones', reason: 'Changed my mind / no longer needed', status: 'Inspected', grade: 'A · Unopened', destination: 'Gauteng Warehouse' },
  { id: 'RET-4098', parcel: 'MTF-RTN-4098', from: 'Sandton Gadget Hub', productId: 'precision-pour-over-kettle', reason: 'Stopped working / faulty', status: 'Inspected', grade: 'C · Faulty', destination: 'Gauteng Warehouse (vendor claim)' },
  { id: 'RET-4113', parcel: 'MTF-RTN-4113', from: 'Rosebank Corner Store', productId: 'speckled-stoneware-set', reason: 'Arrived damaged', status: 'Received at DC', grade: null, destination: null },
  { id: 'RET-4117', parcel: 'MTF-RTN-4117', from: 'Midrand Mall Parcels', productId: 'full-grain-market-tote', reason: 'Not as described', status: 'In transit to DC', grade: null, destination: null },
].map((r) => ({ ...r, name: P[r.productId].name, vendorId: P[r.productId].vendorId, fulfilment: WAREHOUSE_VENDORS.includes(P[r.productId].vendorId) ? 'warehouse' : 'vendor' }));

export const RETURN_GRADES = ['A · Unopened', 'B · Opened, as new', 'C · Faulty', 'D · Damaged'];
export const DISCREPANCY_TYPES = ['Missing parcel', 'Extra parcel (not on manifest)', 'Damaged parcel', 'Wrong destination label', 'Weight mismatch'];

export const discrepancies = [
  { id: 'DSC-0142', parcel: 'MTF-TRK-700188', manifest: 'MAN-WH-1217-02', type: 'Damaged parcel', severity: 'High', status: 'Investigating', note: 'Carton crushed on one corner; contents not yet checked.', at: hoursAgo(18), by: 'Sifiso Khoza' },
  { id: 'DSC-0139', parcel: 'MTF-TRK-700161', manifest: 'MAN-WH-1217-01', type: 'Missing parcel', severity: 'Urgent', status: 'Open', note: 'On manifest, not scanned at inbound.', at: hoursAgo(30), by: 'Sifiso Khoza' },
  { id: 'DSC-0131', parcel: 'MTF-TRK-700102', manifest: 'MAN-WH-1215-02', type: 'Wrong destination label', severity: 'Normal', status: 'Resolved', note: 'Relabelled for Sandton Gadget Hub.', at: hoursAgo(80), by: 'Michelle Daniels', resolution: 'Relabelled and re-sorted' },
];

// ================================================================ Retail Point (RP-04)

export const RETAIL_POINT = { id: 'RP-04', name: 'Rosebank Corner Store', operator: 'Ahmed Patel', capacity: 60, address: '12 Tyrwhitt Ave, Rosebank, Johannesburg, 2196' };

/**
 * Parcels at the branch. `pin` is the customer's collection OTP and `qr` the code in their
 * account; staff never see them in production (they are shown in dev builds only).
 */
export const rpParcels = [
  { id: 'MTF-TRK-700236', orderId: 'MTF-89442', customer: 'Thandi Zulu', phone: '+27 82 ••• 4410', items: 1, status: 'On the way', manifest: 'MAN-DC-1218-RP-E', pin: '4826', qr: 'MTFQR-89442' },
  { id: 'MTF-TRK-700233', orderId: 'MTF-89451', customer: 'Claire Bennett', phone: '+27 82 ••• 2231', items: 1, status: 'Ready for collection', shelf: 'S-03', readyAt: hoursAgo(46), remindersSent: [1], pin: '7351', qr: 'MTFQR-89451' },
  { id: 'MTF-TRK-700219', orderId: 'MTF-89410', customer: 'Kabelo Sithole', phone: '+27 71 ••• 9087', items: 3, status: 'Ready for collection', shelf: 'S-07', readyAt: hoursAgo(24 * 4.2), remindersSent: [1, 4], pin: '1564', qr: 'MTFQR-89410' },
  { id: 'MTF-TRK-700188', orderId: 'MTF-89377', customer: 'Megan Naidoo', phone: '+27 84 ••• 5520', items: 1, status: 'Ready for collection', shelf: 'S-01', readyAt: hoursAgo(24 * 6.3), remindersSent: [1, 4, 6], pin: '3390', qr: 'MTFQR-89377' },
  { id: 'MTF-TRK-700150', orderId: 'MTF-89302', customer: 'Musa Dlamini', phone: '+27 72 ••• 3001', items: 1, status: 'Ready for collection', shelf: 'S-05', readyAt: hoursAgo(24 * 7.4), remindersSent: [1, 4, 6], pin: '2207', qr: 'MTFQR-89302' },
  { id: 'MTF-TRK-700121', orderId: 'MTF-89260', customer: 'Fatima Adams', phone: '+27 79 ••• 6612', items: 1, status: 'Collected by customer', shelf: null, readyAt: hoursAgo(80), collectedAt: hoursAgo(3), collectedBy: 'Ahmed Patel', method: 'OTP' },
];

/** Authorised returns a customer may drop off, keyed by return code. */
export const authorisedReturns = [
  { code: 'R4122', returnId: 'RET-4122', orderId: 'MTF-89260', customer: 'Fatima Adams', productId: 'waffle-organic-cotton-throw', reason: 'Changed my mind / no longer needed' },
  { code: 'R4125', returnId: 'RET-4125', orderId: 'MTF-89188', customer: 'Nomsa Mahlangu', productId: 'speckled-stoneware-set', reason: 'Arrived damaged' },
].map((r) => ({ ...r, name: P[r.productId].name }));

export const rpOutgoing = [
  { id: 'MTF-RTN-4113', type: 'Return', ref: 'RET-4113', description: 'Speckled Stoneware Set (4-Pc) · condition: box dented', productId: 'speckled-stoneware-set', status: 'Handed to DC driver', handedTo: 'Moses Kekana', handedAt: hoursAgo(16), since: hoursAgo(20) },
];

export const RETURN_CONDITIONS = ['Unopened, in original packaging', 'Opened, looks unused', 'Used', 'Damaged packaging', 'Damaged item'];

/** Today's desk log (no cash handling: Martify has no cash on delivery). */
export const rpTransactions = [
  { id: 'TX-5531', at: hoursAgo(3), type: 'Collected', ref: 'MTF-89260', staff: 'Ahmed Patel', commission: 10 },
  { id: 'TX-5528', at: hoursAgo(20), type: 'Return accepted', ref: 'RET-4113', staff: 'Ahmed Patel', commission: 10 },
  { id: 'TX-5527', at: hoursAgo(46), type: 'Parcel received', ref: 'MTF-TRK-700233', staff: 'Ahmed Patel', commission: 0 },
  { id: 'TX-5526', at: hoursAgo(100), type: 'Parcel received', ref: 'MTF-TRK-700219', staff: 'Ahmed Patel', commission: 0 },
];

export const rpStatements = [
  { period: '2026-12', label: 'December 2026 (to date)', collections: 148, returns: 6, status: 'Open' },
  { period: '2026-11', label: 'November 2026', collections: 212, returns: 9, status: 'Paid' },
  { period: '2026-10', label: 'October 2026', collections: 176, returns: 7, status: 'Paid' },
];

// ================================================================ delivery partner (DP-01)

export const DRIVER = { id: 'DP-01', name: 'Thabo Sithole', vehicle: 'Panel van · GP 72 LB', zone: 'Johannesburg North', route: 'RT-1218-HN' };

export const FAILED_REASONS = ['Customer not home', 'Address not found', 'Access denied (gate or security)', 'Customer refused the parcel', 'Parcel damaged', 'Unsafe to deliver'];

export const stops = [
  { stop: 1, parcel: 'MTF-TRK-700235', orderId: 'MTF-89445', recipient: 'Pieter van Wyk', phone: '+27 83 ••• 7781', address: '14 Ash Rd, Craighall Park, Johannesburg', instructions: 'Gate code at the intercom; dog is friendly.', window: '09:00–12:00', status: 'Delivered', deliveredAt: hoursAgo(0.8) },
  { stop: 2, parcel: 'MTF-TRK-700240', orderId: 'MTF-89398', recipient: 'Ayesha Patel', phone: '+27 82 ••• 3390', address: 'Unit 12, The Oaks, 3 Bompas Rd, Dunkeld', instructions: 'Leave with security at reception if not home.', window: '09:00–12:00', status: 'Out for delivery' },
  { stop: 3, parcel: 'MTF-TRK-700244', orderId: 'MTF-89455', recipient: 'Sizwe Mthembu', phone: '+27 72 ••• 1028', address: '88 Jan Smuts Ave, Parktown North', instructions: '', window: '12:00–15:00', status: 'Out for delivery' },
  { stop: 4, parcel: 'MTF-TRK-700251', orderId: 'MTF-89462', recipient: 'Megan Naidoo', phone: '+27 84 ••• 5520', address: '5 Tyrone Ave, Parkview', instructions: 'Call on arrival.', window: '12:00–15:00', status: 'Out for delivery' },
  { stop: 5, parcel: 'MTF-TRK-700258', orderId: 'MTF-89469', recipient: 'Kabelo Sithole', phone: '+27 71 ••• 9087', address: '21 3rd Ave, Melville', instructions: '', window: '15:00–18:00', status: 'Out for delivery' },
];

export const driverEarnings = [
  { id: 'DE-881', at: hoursAgo(0.8), description: 'Delivery · MTF-TRK-700235', status: 'Pending', amount: 72 },
  { id: 'DE-874', at: hoursAgo(24), description: 'Route RT-1217-HN · 39 deliveries', status: 'Available', amount: 2808 },
  { id: 'DE-860', at: hoursAgo(48), description: 'Route RT-1216-HN · 41 deliveries', status: 'Available', amount: 2952 },
  { id: 'DE-851', at: hoursAgo(73), description: 'Payout to Capitec •••• 2214', status: 'Paid', amount: -5120 },
];
/** Placeholder per-delivery rate until the Shipday price list arrives. */
export const DRIVER_RATE_PLACEHOLDER = 72;

// ================================================================ shared staff session

export const staffSession = {
  name: 'Thabo Sithole',
  email: 'thabo.sithole@drivers.martify.co.za',
  phone: '+27 82 555 0144',
  role: 'Delivery Partner',
  twoFactor: false,
  lastPasswordChange: '2026-09-02',
};

export const staffNotifications = [
  { id: 'SN-1', at: hoursAgo(0.5), icon: 'route', title: 'Route RT-1218-HN updated', body: '2 stops added in Parkview and Melville.', link: '/delivery', read: false },
  { id: 'SN-2', at: hoursAgo(20), icon: 'payments', title: 'Payout paid', body: 'R5 120.00 was paid to Capitec •••• 2214.', link: '/delivery/wallet', read: false },
  { id: 'SN-3', at: hoursAgo(50), icon: 'security', title: 'New sign-in', body: 'Signed in on a new phone (Android, Johannesburg).', link: '/staff/profile', read: true },
  { id: 'SN-4', at: hoursAgo(98), icon: 'campaign', title: 'Holiday schedule', body: 'No routes on 25 and 26 December. Check your shifts.', link: null, read: true },
];
