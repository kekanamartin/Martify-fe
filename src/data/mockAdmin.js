/**
 * Mock data for Admin Control. Names, numbers and references are fictional.
 * Fees and commissions are the recommended defaults in docs/BUILD_PLAN.md until
 * Martin confirms them; in production they come from the settings table.
 * TODO: Replace with real API data (see services/adminApi.js).
 */
import { products } from './mockProducts';
import { vendors } from './mockVendors';
import { retailPoints } from './mockRetailPoints';

/** Deterministic pseudo-random numbers so mock data is stable between reloads. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const rand = seeded(20261218);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const NOW = new Date('2026-12-18T10:00:00+02:00').getTime();
const hoursAgo = (h) => new Date(NOW - h * 3600000).toISOString();

/** The nine roles in the planning document, section 2.13. */
export const ROLES = [
  { id: 'super-admin', name: 'Super Admin', access: 'All modules', staff: true },
  { id: 'marketplace-admin', name: 'Marketplace Admin', access: 'Products, vendors, orders', staff: true },
  { id: 'finance-admin', name: 'Finance Admin', access: 'Payments, wallets, payouts', staff: true },
  { id: 'warehouse-manager', name: 'Warehouse Manager', access: 'Their assigned warehouse', staff: true },
  { id: 'dc-manager', name: 'DC Manager', access: 'Their assigned DC', staff: true },
  { id: 'retail-point-operator', name: 'Retail Point Operator', access: 'Their assigned branch', staff: true },
  { id: 'vendor', name: 'Vendor', access: 'Their own products and orders', staff: false },
  { id: 'delivery-partner', name: 'Delivery Partner', access: 'Their assigned shipments', staff: false },
  { id: 'customer', name: 'Customer', access: 'Their own profile and orders', staff: false },
];

/** Admin modules and which staff roles may open them (permission matrix). */
export const MODULES = [
  { id: 'orders', name: 'Orders', roles: ['super-admin', 'marketplace-admin'] },
  { id: 'products', name: 'Products, categories & brands', roles: ['super-admin', 'marketplace-admin'] },
  { id: 'vendors', name: 'Vendors', roles: ['super-admin', 'marketplace-admin'] },
  { id: 'customers', name: 'Customers & support', roles: ['super-admin', 'marketplace-admin'] },
  { id: 'logistics', name: 'Warehouses, DCs, Retail Points & shipments', roles: ['super-admin'] },
  { id: 'payments', name: 'Payments & wallets', roles: ['super-admin', 'finance-admin'] },
  { id: 'payouts', name: 'Payouts & commissions', roles: ['super-admin', 'finance-admin'] },
  { id: 'reports', name: 'Reports', roles: ['super-admin', 'marketplace-admin', 'finance-admin'] },
  { id: 'settings', name: 'Staff, settings & integrations', roles: ['super-admin'] },
];

export const staff = [
  { id: 'STF-01', name: 'Dana Keller', email: 'dana.keller@martify.co.za', role: 'super-admin', twoFactor: true, lastLoginAt: hoursAgo(0.3), status: 'Active', assignment: null },
  { id: 'STF-02', name: 'Sipho Ndlovu', email: 'sipho.ndlovu@martify.co.za', role: 'marketplace-admin', twoFactor: true, lastLoginAt: hoursAgo(2), status: 'Active', assignment: null },
  { id: 'STF-03', name: 'Priya Naidoo', email: 'priya.naidoo@martify.co.za', role: 'finance-admin', twoFactor: true, lastLoginAt: hoursAgo(5), status: 'Active', assignment: null },
  { id: 'STF-04', name: 'Johan Pretorius', email: 'johan.pretorius@martify.co.za', role: 'warehouse-manager', twoFactor: false, lastLoginAt: hoursAgo(1), status: 'Active', assignment: 'WH-GP-01' },
  { id: 'STF-05', name: 'Lerato Mokoena', email: 'lerato.mokoena@martify.co.za', role: 'dc-manager', twoFactor: false, lastLoginAt: hoursAgo(3), status: 'Active', assignment: 'DC-GP-01' },
  { id: 'STF-06', name: 'Ahmed Patel', email: 'ahmed@rosebankcorner.co.za', role: 'retail-point-operator', twoFactor: false, lastLoginAt: hoursAgo(26), status: 'Active', assignment: 'RP-04' },
  { id: 'STF-07', name: 'Kagiso Molefe', email: 'kagiso.molefe@martify.co.za', role: 'marketplace-admin', twoFactor: false, lastLoginAt: null, status: 'Invited', assignment: null },
];

// ------------------------------------------------------------------ customers

const FIRST = ['Claire', 'Lindiwe', 'Pieter', 'Ayesha', 'Musa', 'Nomsa', 'Thandi', 'Ruan', 'Zanele', 'Kabelo', 'Fatima', 'Jabu', 'Megan', 'Sizwe'];
const LAST = ['Bennett', 'Khumalo', 'van Wyk', 'Patel', 'Dlamini', 'Mahlangu', 'Zulu', 'Botha', 'Nkosi', 'Sithole', 'Adams', 'Shabalala', 'Naidoo', 'Mthembu'];
const CITIES = ['Johannesburg', 'Pretoria', 'Centurion', 'Midrand', 'Soweto', 'Sandton', 'Randburg'];

export const customers = FIRST.map((first, i) => {
  const orders = i === 0 ? 7 : Math.floor(rand() * 9);
  return {
    id: `CUS-${10421 + i * 37}`,
    name: `${first} ${LAST[i]}`,
    email: `${first.toLowerCase()}.${LAST[i].toLowerCase().replace(/\s/g, '')}@example.co.za`,
    phone: `+27 8${Math.floor(rand() * 9) + 1} ${String(Math.floor(rand() * 900) + 100)} ${String(Math.floor(rand() * 9000) + 1000)}`,
    city: i === 0 ? 'Johannesburg' : pick(CITIES),
    joinedAt: hoursAgo(24 * (30 + Math.floor(rand() * 600))),
    orders,
    spend: i === 0 ? 14872 : Math.round(orders * (600 + rand() * 1800)),
    wallet: i === 0 ? 450 : Math.round(rand() * 4) * 125 * (rand() > 0.5 ? 1 : 0),
    status: i === 9 ? 'Suspended' : 'Active',
    verified: { email: true, mobile: i % 5 !== 3 },
  };
});

// ------------------------------------------------------------------ orders

const PAYMENT_METHODS = ['PayFast · Card', 'PayFast · Instant EFT', 'Wallet', 'Wallet + PayFast · Card'];
const STATUS_POOL = [
  'Pending payment', 'Payment confirmed', 'Awaiting vendor processing', 'Processing', 'Received at warehouse', 'Packed', 'Dispatched to DC',
  'Received at DC', 'Dispatched to Retail Point', 'Ready for collection', 'Out for delivery', 'Delivered', 'Collected by customer', 'Delivered',
  'Collected by customer', 'Return requested', 'Refunded', 'Cancelled', 'Payment failed', 'Delivery failed', 'Partially refunded',
];

export const orders = Array.from({ length: 34 }, (_, i) => {
  const customer = customers[i % customers.length];
  const lines = Array.from({ length: 1 + Math.floor(rand() * 2.4) }, () => {
    // The live catalogue cache may still be empty when this module first loads.
    const p = pick(products) ?? { id: 'sample-product', name: 'Sample product', vendorId: 'sample-vendor', price: 0 };
    return { productId: p.id, name: p.name, vendorId: p.vendorId, qty: rand() > 0.8 ? 2 : 1, price: p.price };
  });
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const collection = rand() > 0.45;
  const rp = collection ? pick(retailPoints) : null;
  const delivery = subtotal >= 1000 ? 0 : collection ? 59 : 99;
  const status = i < 3 ? ['Awaiting vendor processing', 'Payment confirmed', 'Pending payment'][i] : STATUS_POOL[Math.floor(rand() * STATUS_POOL.length)];
  return {
    id: `MTF-${89540 - i * 7}`,
    placedAt: hoursAgo(i * 5.5 + rand() * 4),
    customerId: customer.id,
    customer: customer.name,
    email: customer.email,
    channel: collection ? 'Retail Point' : 'Home delivery',
    destination: collection ? rp.name : `${pick(CITIES)}, Gauteng`,
    retailPointId: rp?.id ?? null,
    lines,
    vendorIds: [...new Set(lines.map((l) => l.vendorId))],
    subtotal,
    delivery,
    total: subtotal + delivery,
    payment: pick(PAYMENT_METHODS),
    payfastRef: `pf_${(1849200 + i * 13).toString()}`,
    status,
  };
});

// ------------------------------------------------------------------ vendors

const vendorStats = { 'klang-audio-lab': 109103, 'kiln-and-meadow': 41260, 'loom-and-loom': 28790, 'atelier-brass-co': 33515, 'hearth-and-brew': 52480, 'tanner-and-oak': 24340 };

export const adminVendors = [
  ...vendors.map((v, i) => ({
    id: v.id,
    name: v.name,
    legalName: `${v.name} (Pty) Ltd`,
    registrationNo: `20${18 + (i % 6)}/${400000 + i * 13579}/07`,
    category: products.find((p) => p.vendorId === v.id)?.categoryId ?? 'home-and-kitchen',
    province: v.province,
    city: v.city,
    fulfilment: v.fulfilment,
    vatRegistered: v.vatRegistered,
    status: v.id === 'tanner-and-oak' ? 'Suspended' : 'Approved',
    suspendReason: v.id === 'tanner-and-oak' ? 'Bank confirmation letter expired' : null,
    appliedAt: v.joined,
    sales30: vendorStats[v.id] ?? 0,
    products: products.filter((p) => p.vendorId === v.id).length,
    rating: v.rating,
    bankVerified: v.id !== 'tanner-and-oak',
    commissionOverride: null,
    contact: { name: ['Thabo Mokoena', 'Anele Mbeki', 'Sarah Botha', 'Kyle Adams', 'Naledi Zulu', 'Grant Fourie'][i], email: `hello@${v.id.replace(/-/g, '')}.co.za` },
    documents: ['CIPC company registration (CoR 14.3)', 'Director ID document', 'Bank confirmation letter', v.vatRegistered && 'VAT registration certificate'].filter(Boolean).map((t) => ({ type: t, status: 'Approved' })),
  })),
  {
    id: 'solstice-ceramics', name: 'Solstice Ceramics Studio', legalName: 'Solstice Ceramics Studio (Pty) Ltd', registrationNo: '2024/118204/07', category: 'home-and-kitchen',
    province: 'Gauteng', city: 'Pretoria', fulfilment: 'vendor', vatRegistered: false, status: 'Pending review', appliedAt: hoursAgo(20), sales30: 0, products: 0, rating: null,
    bankVerified: false, commissionOverride: null, contact: { name: 'Marike Venter', email: 'studio@solsticeceramics.co.za' },
    documents: [{ type: 'CIPC company registration (CoR 14.3)', status: 'Uploaded' }, { type: 'Director ID document', status: 'Uploaded' }, { type: 'Bank confirmation letter', status: 'Uploaded' }],
  },
  {
    id: 'urban-volt', name: 'Urban Volt Appliances', legalName: 'Urban Volt Trading (Pty) Ltd', registrationNo: '2021/774310/07', category: 'appliances',
    province: 'Gauteng', city: 'Midrand', fulfilment: 'warehouse', vatRegistered: true, status: 'Pending review', appliedAt: hoursAgo(44), sales30: 0, products: 0, rating: null,
    bankVerified: false, commissionOverride: null, contact: { name: 'Bongani Shezi', email: 'accounts@urbanvolt.co.za' },
    documents: [{ type: 'CIPC company registration (CoR 14.3)', status: 'Uploaded' }, { type: 'Director ID document', status: 'Uploaded' }, { type: 'Bank confirmation letter', status: 'Missing' }, { type: 'VAT registration certificate', status: 'Uploaded' }],
  },
  {
    id: 'little-sprout', name: 'Little Sprout Baby Co.', legalName: 'Thandeka Mahlangu (sole proprietor)', registrationNo: null, category: 'baby-and-kids',
    province: 'Gauteng', city: 'Soweto', fulfilment: 'vendor', vatRegistered: false, status: 'Pending review', appliedAt: hoursAgo(70), sales30: 0, products: 0, rating: null,
    bankVerified: false, commissionOverride: null, contact: { name: 'Thandeka Mahlangu', email: 'thandeka@littlesprout.co.za' },
    documents: [{ type: 'Director ID document', status: 'Uploaded' }, { type: 'Bank confirmation letter', status: 'Uploaded' }],
  },
];

// ------------------------------------------------------------------ catalogue

/** Starting category list from the planning document, with recommended commission rates. */
export const adminCategories = [
  { id: 'appliances', name: 'Appliances', rate: 0.08, subcategories: ['Kitchen appliances', 'Laundry', 'Small appliances'] },
  { id: 'electronics', name: 'Electronics', rate: 0.06, subcategories: ['Audio', 'Speakers', 'Accessories'] },
  { id: 'home-and-kitchen', name: 'Home and Kitchen', rate: 0.12, subcategories: ['Ceramics and Tableware', 'Linens and Textiles', 'Coffee and Tea', 'Lighting'] },
  { id: 'cleaning-equipment', name: 'Cleaning Equipment', rate: 0.1, subcategories: [] },
  { id: 'packaging-materials', name: 'Packaging Materials', rate: 0.1, subcategories: [] },
  { id: 'tools-and-hardware', name: 'Tools and Hardware', rate: 0.1, subcategories: [] },
  { id: 'furniture', name: 'Furniture', rate: 0.12, subcategories: [] },
  { id: 'office-supplies', name: 'Office Supplies', rate: 0.12, subcategories: [] },
  { id: 'garden-and-outdoor', name: 'Garden and Outdoor', rate: 0.12, subcategories: [] },
  { id: 'automotive', name: 'Automotive', rate: 0.1, subcategories: [] },
  { id: 'personal-care', name: 'Personal Care', rate: 0.12, subcategories: [] },
  { id: 'baby-and-kids', name: 'Baby and Kids', rate: 0.12, subcategories: [] },
  { id: 'sports-and-leisure', name: 'Sports and Leisure', rate: 0.12, subcategories: [] },
  { id: 'fashion-and-accessories', name: 'Fashion and Accessories', rate: 0.15, subcategories: ['Bags', 'Scarves and Knitwear'] },
].map((c) => ({ ...c, active: true, skus: products.filter((p) => p.categoryId === c.id).length }));

/** Products waiting for approval, plus one rejected example. */
export const productSubmissions = [
  { id: 'klang-studio-monitor-pair', name: 'Studio Monitor Pair (Gen 2)', vendorId: 'klang-audio-lab', categoryId: 'electronics', price: 6499, image: '/images/prod_speaker.jpg', status: 'Pending review', submittedAt: hoursAgo(6), checks: { photos: true, description: true, barcode: false, weight: true } },
  { id: 'brass-wall-sconce', name: 'Brushed Brass Wall Sconce', vendorId: 'atelier-brass-co', categoryId: 'home-and-kitchen', price: 1899, image: '/images/interest_home_living.jpg', status: 'Pending review', submittedAt: hoursAgo(18), checks: { photos: true, description: true, barcode: true, weight: true } },
  { id: 'cold-brew-tower', name: 'Glass Cold Brew Tower', vendorId: 'hearth-and-brew', categoryId: 'appliances', price: 3299, image: '/images/interest_kitchen.jpg', status: 'Pending review', submittedAt: hoursAgo(30), checks: { photos: false, description: true, barcode: true, weight: true } },
  { id: 'replica-sneakers', name: 'Designer-style Sneakers', vendorId: 'tanner-and-oak', categoryId: 'fashion-and-accessories', price: 499, image: '/images/interest_fashion.jpg', status: 'Rejected', submittedAt: hoursAgo(120), rejectReason: 'Possible counterfeit branding in photos', checks: { photos: true, description: false, barcode: false, weight: true } },
];

// ------------------------------------------------------------------ logistics network

export const warehouses = [
  { id: 'WH-GP-01', name: 'Gauteng Warehouse', city: 'Midrand', province: 'Gauteng', manager: 'Johan Pretorius', capacity: 12000, onHand: 4870, inboundToday: 2, pickBacklog: 14, status: 'Active' },
  { id: 'WH-WC-01', name: 'Western Cape Warehouse', city: 'Cape Town', province: 'Western Cape', manager: null, capacity: 0, onHand: 0, inboundToday: 0, pickBacklog: 0, status: 'Planned' },
  { id: 'WH-KZN-01', name: 'KwaZulu-Natal Warehouse', city: 'Durban', province: 'KwaZulu-Natal', manager: null, capacity: 0, onHand: 0, inboundToday: 0, pickBacklog: 0, status: 'Planned' },
];

/** Gauteng pilot: one DC (planning Q16). */
export const distributionCentres = [
  { id: 'DC-GP-01', name: 'Johannesburg DC', region: 'Gauteng', city: 'Germiston', manager: 'Lerato Mokoena', parcelsToday: 186, awaitingSort: 23, returnsToInspect: 4, onTime: 0.96, status: 'Active' },
  { id: 'DC-WC-01', name: 'Cape Town DC', region: 'Western Cape', city: 'Bellville', manager: null, parcelsToday: 0, awaitingSort: 0, returnsToInspect: 0, onTime: null, status: 'Planned' },
];

export const adminRetailPoints = retailPoints.map((r, i) => ({
  ...r,
  operator: ['Ahmed Patel', 'Grace Mokoena', 'Kevin Pillay', 'Nandi Sithole', 'Leon du Plessis', 'Refilwe Tau', 'Ivan Kruger'][i % 7],
  capacity: [60, 40, 80, 70, 50, 45, 60][i % 7],
  activeParcels: [38, 12, 66, 41, 9, 22, 30][i % 7],
  collections30: [212, 88, 340, 190, 64, 120, 156][i % 7],
  returns30: [9, 3, 17, 8, 2, 4, 6][i % 7],
  overdue: [2, 0, 5, 1, 0, 0, 1][i % 7],
  status: i === 4 ? 'Paused' : 'Active',
}));

export const deliveryPartners = [
  { id: 'DP-01', name: 'Thabo Sithole', vehicle: 'Panel van', zone: 'Johannesburg North', via: 'Shipday', deliveries30: 412, failed30: 9, rating: 4.8, status: 'Active' },
  { id: 'DP-02', name: 'Moses Kekana', vehicle: 'Motorbike', zone: 'Johannesburg Central', via: 'Shipday', deliveries30: 538, failed30: 21, rating: 4.6, status: 'Active' },
  { id: 'DP-03', name: 'Annerie Visser', vehicle: 'Bakkie', zone: 'Pretoria & Centurion', via: 'Shipday', deliveries30: 301, failed30: 6, rating: 4.9, status: 'Active' },
  { id: 'DP-04', name: 'Sibusiso Dube', vehicle: 'Panel van', zone: 'Soweto & West Rand', via: 'Shipday', deliveries30: 257, failed30: 14, rating: 4.5, status: 'Active' },
  { id: 'DP-05', name: 'Rizwan Moosa', vehicle: 'Motorbike', zone: 'Midrand & Sandton', via: 'Shipday', deliveries30: 0, failed30: 0, rating: null, status: 'Onboarding' },
];

const LEGS = [
  { leg: 'Vendor → Warehouse', from: 'Vendor', to: 'Gauteng Warehouse' },
  { leg: 'Vendor → DC', from: 'Vendor', to: 'Johannesburg DC' },
  { leg: 'Warehouse → DC', from: 'Gauteng Warehouse', to: 'Johannesburg DC' },
  { leg: 'DC → Retail Point', from: 'Johannesburg DC', to: 'Retail Point' },
  { leg: 'DC → Customer', from: 'Johannesburg DC', to: 'Customer' },
  { leg: 'Return → DC', from: 'Retail Point', to: 'Johannesburg DC' },
];
const SHIP_STATUSES = ['Booked', 'Collected', 'In transit', 'In transit', 'Delivered', 'Delivered', 'Delivery failed', 'Received'];

export const shipments = orders.slice(0, 22).map((o, i) => {
  const leg = LEGS[i % LEGS.length];
  const status = SHIP_STATUSES[Math.floor(rand() * SHIP_STATUSES.length)];
  return {
    id: `MTF-TRK-${700120 + i * 9}`,
    orderId: o.id,
    leg: leg.leg,
    from: leg.from === 'Vendor' ? o.lines[0].vendorId : leg.from,
    to: leg.to === 'Retail Point' ? o.destination : leg.to === 'Customer' ? o.destination : leg.to,
    partnerId: deliveryPartners[i % 4].id,
    shipdayRef: `SHPD-${55109000 + i * 37}`,
    status,
    failReason: status === 'Delivery failed' ? pick(['Customer not home', 'Address not found', 'Access denied at complex gate']) : null,
    updatedAt: hoursAgo(i * 2.2 + rand() * 2),
  };
});

/** Stock by product at the warehouse and at vendors (vendor-fulfilled stock is held by the vendor). */
export const inventory = products.map((p, i) => {
  const vendor = vendors.find((v) => v.id === p.vendorId);
  const atWarehouse = vendor?.fulfilment === 'warehouse';
  const onHand = atWarehouse ? p.stock : 0;
  const reserved = atWarehouse ? Math.min(onHand, i % 4) : 0;
  return {
    sku: p.sku, productId: p.id, name: p.name, vendorId: p.vendorId, warehouse: onHand, reserved, vendorHeld: atWarehouse ? 0 : p.stock,
    damaged: i % 5 === 0 && atWarehouse ? 1 : 0, ageDays: atWarehouse ? [12, 41, 8, 63, 22, 30][i % 6] : null,
  };
});

// ------------------------------------------------------------------ returns, reviews, support

const RET_STAGES = ['Requested', 'Authorised', 'Dropped off', 'Received at DC', 'Inspected', 'Refunded', 'Declined'];
export const adminReturns = orders.filter((o) => o.lines.length).slice(4, 13).map((o, i) => {
  const line = o.lines[0];
  const stage = i === 0 ? 'Inspected' : i === 1 ? 'Requested' : RET_STAGES[i % RET_STAGES.length];
  const faulty = i % 3 === 1;
  return {
    id: `RET-${4120 - i * 11}`,
    orderId: o.id,
    customer: o.customer,
    vendorId: line.vendorId,
    productId: line.productId,
    name: line.name,
    amount: line.price,
    reason: faulty ? 'Stopped working / faulty' : pick(['Changed my mind / no longer needed', 'Not as described', 'Wrong item sent', 'Arrived damaged']),
    faulty,
    photos: faulty ? 2 : 0,
    status: stage,
    inspection: ['Inspected', 'Refunded'].includes(stage) ? pick(['Unopened, resaleable', 'Opened, resaleable', 'Faulty confirmed', 'Damaged in transit']) : null,
    requestedAt: hoursAgo(24 * (i + 1)),
    method: o.channel === 'Retail Point' ? `Drop-off at ${o.destination}` : 'Shipday collection',
  };
});

export const moderationReviews = [
  { id: 'REV-640', productId: 'precision-pour-over-kettle', customer: 'Claire Bennett', rating: 5, title: 'Pours like a dream', body: 'The gooseneck gives perfect control and it heats fast. Worth every rand for my morning coffee.', at: hoursAgo(3), status: 'Awaiting moderation', flags: [] },
  { id: 'REV-638', productId: 'full-grain-market-tote', customer: 'Kabelo Sithole', rating: 1, title: 'Terrible, contact me', body: 'Strap broke. WhatsApp me on 082 555 0199 for a better deal on bags.', at: hoursAgo(9), status: 'Awaiting moderation', flags: ['Contains a phone number'] },
  { id: 'REV-635', productId: 'speckled-stoneware-set', customer: 'Megan Naidoo', rating: 4, title: 'Lovely glaze', body: 'Beautiful set, one bowl had a tiny glaze bubble but still very happy with it.', at: hoursAgo(20), status: 'Awaiting moderation', flags: [] },
  { id: 'REV-615', productId: 'klang-headphone-stand-bundle', customer: 'Fatima Adams', rating: 3, title: 'Stand is lovely, box was dented', body: 'Everything worked but the outer box arrived dented. The stand itself is beautiful.', at: hoursAgo(75), status: 'Published', flags: [] },
  { id: 'REV-602', productId: 'roomsync-compact-speaker', customer: 'Jabu Shabalala', rating: 4, title: 'Great sound, app needs work', body: 'Sound is full for the size. Pairing a second speaker took a few tries.', at: hoursAgo(160), status: 'Published', flags: [] },
  { id: 'REV-590', productId: 'waffle-organic-cotton-throw', customer: 'Ruan Botha', rating: 2, title: 'Smaller than expected', body: 'Nice fabric but check the size before buying.', at: hoursAgo(260), status: 'Published', flags: ['Reported by vendor'] },
];

export const adminTickets = [
  { id: 'TKT-1101', customer: 'Lindiwe Khumalo', orderId: 'MTF-89520', category: 'Collection', subject: 'My collection PIN did not arrive', priority: 'High', assignee: 'Sipho Ndlovu', status: 'Open', updatedAt: hoursAgo(0.5),
    messages: [{ from: 'customer', body: 'My parcel says ready for collection at Sandton Gadget Hub but I never got the PIN SMS.', at: hoursAgo(1) }] },
  { id: 'TKT-1098', customer: 'Pieter van Wyk', orderId: 'MTF-89507', category: 'Delivery', subject: 'Can I change my delivery address?', priority: 'Normal', assignee: null, status: 'Open', updatedAt: hoursAgo(3),
    messages: [{ from: 'customer', body: 'I will be at the office tomorrow. Can the speakers go to Centurion Lifestyle Kiosk instead?', at: hoursAgo(3) }] },
  { id: 'TKT-1094', customer: 'Claire Bennett', orderId: 'MTF-89451', category: 'Order', subject: 'Question about the second delivery', priority: 'Normal', assignee: 'Sipho Ndlovu', status: 'Awaiting customer', updatedAt: hoursAgo(20),
    messages: [{ from: 'customer', body: 'Will the vase arrive separately from the headphones?', at: hoursAgo(26) }, { from: 'agent', body: 'Yes, it ships directly from Kiln & Meadow, so it comes as a separate parcel.', at: hoursAgo(20) }] },
  { id: 'TKT-1090', customer: 'Musa Dlamini', orderId: 'MTF-89302', category: 'Refund', subject: 'Refund not showing in my bank', priority: 'High', assignee: 'Priya Naidoo', status: 'Open', updatedAt: hoursAgo(28),
    messages: [{ from: 'customer', body: 'The refund says processed but I cannot see it in my account.', at: hoursAgo(30) }] },
  { id: 'TKT-1082', customer: 'Zanele Nkosi', orderId: null, category: 'Account', subject: 'Delete my account', priority: 'Low', assignee: null, status: 'Open', updatedAt: hoursAgo(50),
    messages: [{ from: 'customer', body: 'Please delete my account and data.', at: hoursAgo(50) }] },
  { id: 'TKT-1042', customer: 'Claire Bennett', orderId: 'MTF-88207', category: 'Return', subject: 'Return drop-off at Rosebank', priority: 'Low', assignee: 'Sipho Ndlovu', status: 'Resolved', updatedAt: hoursAgo(300),
    messages: [{ from: 'customer', body: 'Can I drop my return at Rosebank Corner Store?', at: hoursAgo(310) }, { from: 'agent', body: 'Yes, any active Retail Point accepts returns.', at: hoursAgo(300) }] },
];

// ------------------------------------------------------------------ money

export const payments = orders.slice(0, 26).map((o, i) => {
  const failed = o.status === 'Payment failed';
  const pending = o.status === 'Pending payment';
  const usesPayfast = o.payment !== 'Wallet';
  return {
    id: usesPayfast ? o.payfastRef : `WAL-${o.id.slice(4)}`,
    orderId: o.id,
    customer: o.customer,
    method: o.payment,
    amount: o.total,
    fee: usesPayfast && !failed && !pending ? Math.round(o.total * 0.035 * 100) / 100 : 0,
    status: failed ? 'Failed' : pending ? 'Awaiting ITN' : o.status === 'Refunded' ? 'Refunded' : i === 6 ? 'Amount mismatch' : 'Complete',
    verified: !failed && !pending && i !== 6,
    at: o.placedAt,
  };
});

/** Effective-dated commission and fee rules; old rules are kept for history. */
export const commissionRules = [
  ...adminCategories.map((c) => ({ id: `CR-${c.id}`, scope: 'Category', target: c.name, type: 'percent', value: c.rate, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Dana Keller' })),
  { id: 'CR-v-klang-old', scope: 'Vendor', target: 'Klang Audio Lab', type: 'percent', value: 0.07, effectiveFrom: '2025-03-14', effectiveTo: '2026-10-31', by: 'Dana Keller' },
  { id: 'CR-rp-collect', scope: 'Retail Point', target: 'Collection commission', type: 'fixed', value: 10, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
  { id: 'CR-rp-return', scope: 'Retail Point', target: 'Return commission', type: 'fixed', value: 10, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
  { id: 'CR-wh-small', scope: 'Warehouse fee', target: 'Handling, small', type: 'fixed', value: 8, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
  { id: 'CR-wh-medium', scope: 'Warehouse fee', target: 'Handling, medium', type: 'fixed', value: 15, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
  { id: 'CR-wh-large', scope: 'Warehouse fee', target: 'Handling, large', type: 'fixed', value: 30, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
  { id: 'CR-wh-storage', scope: 'Warehouse fee', target: 'Storage after 35 days (per item per week)', type: 'fixed', value: 2, effectiveFrom: '2026-11-01', effectiveTo: null, by: 'Priya Naidoo' },
];

/** Wallet holders by type; balances split into available / pending / reserved. */
export const wallets = {
  customer: customers.map((c, i) => ({ id: `WCU-${c.id.slice(4)}`, holderId: c.id, holder: c.name, available: c.wallet, pending: 0, reserved: i === 2 ? 120 : 0, lastActivity: hoursAgo(24 * (i + 1)), status: c.status === 'Suspended' ? 'Frozen' : 'Active' })),
  vendor: adminVendors.filter((v) => v.status !== 'Pending review').map((v, i) => ({ id: `WVE-${100 + i}`, holderId: v.id, holder: v.name, available: v.id === 'klang-audio-lab' ? 6420.5 : Math.round(v.sales30 * 0.12), pending: Math.round(v.sales30 * 0.09), reserved: i === 1 ? 750 : 0, lastActivity: hoursAgo(10 + i * 7), status: v.status === 'Suspended' ? 'Frozen' : 'Active', bankVerified: v.bankVerified })),
  'retail-point': adminRetailPoints.map((r, i) => ({ id: `WRP-${r.id.slice(3)}`, holderId: r.id, holder: r.name, available: (r.collections30 + r.returns30) * 10 - (i % 3) * 400, pending: r.activeParcels * 10, reserved: 0, collections30: r.collections30, returns30: r.returns30, lastActivity: hoursAgo(2 + i), status: r.status === 'Paused' ? 'Frozen' : 'Active' })),
  'delivery-partner': deliveryPartners.filter((d) => d.deliveries30).map((d, i) => ({ id: `WDP-${d.id.slice(3)}`, holderId: d.id, holder: d.name, available: [5810, 7230, 4440, 3390][i], pending: [620, 940, 310, 480][i], reserved: 0, deliveries30: d.deliveries30, lastActivity: hoursAgo(1 + i * 3), status: 'Active' })),
};

/** Ledger lines for any wallet (generated per holder). Every movement has a unique reference. */
export function ledgerFor(type, walletId) {
  const r = seeded(walletId.split('').reduce((s, c) => s + c.charCodeAt(0), 7));
  const kinds = {
    customer: [['Refund credit', 1], ['Order payment', -1], ['Goodwill credit', 1]],
    vendor: [['Sale settled', 1], ['Commission', -1], ['Warehouse handling fee', -1], ['Refund debit', -1], ['Payout', -1]],
    'retail-point': [['Collection commission', 1], ['Return commission', 1], ['Payout', -1]],
    'delivery-partner': [['Delivery earnings', 1], ['Payout', -1]],
  }[type];
  return Array.from({ length: 9 }, (_, i) => {
    const [kind, sign] = kinds[Math.floor(r() * kinds.length)];
    const amount = Math.round((kind.includes('commission') && type === 'retail-point' ? 10 * (1 + Math.floor(r() * 30)) : 50 + r() * 2400) * 100) / 100;
    return { ref: `LED-${walletId.slice(-3)}-${String(9871 - i * 17)}`, at: hoursAgo(i * 19 + r() * 10), kind, amount: sign * amount, by: kind === 'Goodwill credit' ? 'Sipho Ndlovu' : 'System' };
  });
}

/** Martify's own operating wallet: revenue in, costs out. */
export const martifyLedger = [
  { ref: 'LED-MTF-30411', at: hoursAgo(2), category: 'Commission', reference: 'MTF-89211 · Klang Audio Lab', amount: 287.88 },
  { ref: 'LED-MTF-30410', at: hoursAgo(2), category: 'Warehouse fee', reference: 'MTF-89211 · handling ×2', amount: 16 },
  { ref: 'LED-MTF-30402', at: hoursAgo(5), category: 'PayFast fee', reference: 'pf_1849213', amount: -84.12 },
  { ref: 'LED-MTF-30398', at: hoursAgo(8), category: 'Retail Point commission', reference: 'RP-11 · collection MTF-89302', amount: -10 },
  { ref: 'LED-MTF-30390', at: hoursAgo(12), category: 'Delivery fee collected', reference: 'MTF-89398', amount: 99 },
  { ref: 'LED-MTF-30388', at: hoursAgo(12), category: 'Delivery partner cost', reference: 'SHPD-55109421', amount: -72 },
  { ref: 'LED-MTF-30371', at: hoursAgo(20), category: 'Coupon (Martify funded)', reference: 'WELCOME10 · MTF-89451', amount: -239.9 },
  { ref: 'LED-MTF-30355', at: hoursAgo(30), category: 'Commission', reference: 'MTF-89188 · Hearth & Brew', amount: 139.92 },
  { ref: 'LED-MTF-30340', at: hoursAgo(40), category: 'Storage fee', reference: 'Loom & Loom · 14 items over 35 days', amount: 28 },
  { ref: 'LED-MTF-30322', at: hoursAgo(52), category: 'PayFast fee', reference: 'pf_1849174', amount: -45.6 },
];

export const payoutRequests = [
  { id: 'PAY-2026-123', type: 'Vendor', holderId: 'klang-audio-lab', holder: 'Klang Audio Lab', bank: 'FNB •••• 7712', bankVerified: true, amount: 1000, requestedAt: hoursAgo(1), status: 'Requested' },
  { id: 'PAY-2026-122', type: 'Vendor', holderId: 'hearth-and-brew', holder: 'Hearth & Brew', bank: 'Nedbank •••• 2209', bankVerified: true, amount: 4820.4, requestedAt: hoursAgo(9), status: 'Requested' },
  { id: 'PAY-2026-121', type: 'Retail Point', holderId: 'RP-11', holder: 'Sandton Gadget Hub', bank: 'Capitec Business •••• 5531', bankVerified: true, amount: 2900, requestedAt: hoursAgo(14), status: 'Requested' },
  { id: 'PAY-2026-120', type: 'Vendor', holderId: 'tanner-and-oak', holder: 'Tanner & Oak', bank: 'Absa •••• 0094', bankVerified: false, amount: 2150, requestedAt: hoursAgo(30), status: 'On hold' },
  { id: 'PAY-2026-118', type: 'Delivery Partner', holderId: 'DP-02', holder: 'Moses Kekana', bank: 'Standard Bank •••• 3318', bankVerified: true, amount: 3600, requestedAt: hoursAgo(33), status: 'Approved' },
  { id: 'PAY-2026-119', type: 'Vendor', holderId: 'klang-audio-lab', holder: 'Klang Audio Lab', bank: 'FNB •••• 7712', bankVerified: true, amount: 4200, requestedAt: hoursAgo(96), status: 'Paid', paidAt: hoursAgo(73) },
  { id: 'PAY-2026-117', type: 'Retail Point', holderId: 'RP-04', holder: 'Rosebank Corner Store', bank: 'FNB •••• 8120', bankVerified: true, amount: 1850, requestedAt: hoursAgo(100), status: 'Paid', paidAt: hoursAgo(73) },
];

export const adminCoupons = [
  { code: 'WELCOME10', description: '10% off a first order over R500', type: 'percent', value: 10, minSpend: 500, fundedBy: 'Martify', used: 412, limit: 5000, endsAt: '2027-03-31', status: 'Active' },
  { code: 'MARTIFY150', description: 'R150 off orders over R1 500', type: 'fixed', value: 150, minSpend: 1500, fundedBy: 'Martify', used: 96, limit: 1000, endsAt: '2027-01-31', status: 'Active' },
  { code: 'KLANG15', description: '15% off Klang Audio Lab orders over R2 000', type: 'percent', value: 15, minSpend: 2000, fundedBy: 'Klang Audio Lab', used: 29, limit: 500, endsAt: '2027-01-31', status: 'Active' },
  { code: 'SPRING25', description: '25% off Home and Kitchen', type: 'percent', value: 25, minSpend: 0, fundedBy: 'Martify', used: 1204, limit: 1200, endsAt: '2026-10-31', status: 'Expired' },
];

// ------------------------------------------------------------------ governance

export const notificationTemplates = [
  { id: 'NT-01', name: 'Order confirmed', channel: 'Email', trigger: 'Payment confirmed', status: 'Active', subject: 'Your Martify order {{order_id}} is confirmed', body: 'Hi {{first_name}},\n\nThanks for your order {{order_id}} of {{order_total}}. We will let you know as each parcel moves.' },
  { id: 'NT-02', name: 'Login and sign-up OTP', channel: 'SMS', trigger: 'OTP requested', status: 'Active', subject: null, body: 'Your Martify code is {{otp}}. It expires in 10 minutes. Never share this code.' },
  { id: 'NT-03', name: 'Ready for collection', channel: 'SMS + Email', trigger: 'Ready for collection', status: 'Active', subject: 'Your parcel is ready at {{retail_point}}', body: 'Hi {{first_name}}, order {{order_id}} is ready at {{retail_point}}. Collection PIN: {{collection_pin}}. Collect by {{hold_until}}.' },
  { id: 'NT-04', name: 'Collection reminder', channel: 'SMS', trigger: 'Days 4 and 6 of the 7-day hold', status: 'Active', subject: null, body: 'Reminder: order {{order_id}} is waiting at {{retail_point}} until {{hold_until}}. PIN {{collection_pin}}.' },
  { id: 'NT-05', name: 'Out for delivery', channel: 'SMS', trigger: 'Out for delivery', status: 'Active', subject: null, body: 'Your Martify parcel {{tracking_id}} is out for delivery today. Track it: {{tracking_url}}' },
  { id: 'NT-06', name: 'Return authorised', channel: 'Email', trigger: 'Return authorised', status: 'Active', subject: 'Return {{return_id}} approved', body: 'Hi {{first_name}}, your return is approved. Drop it at any Retail Point with code {{return_code}}.' },
  { id: 'NT-07', name: 'Refund processed', channel: 'Email', trigger: 'Refunded', status: 'Active', subject: 'Refund of {{refund_amount}} processed', body: 'Hi {{first_name}}, we have refunded {{refund_amount}} to your {{refund_method}}.' },
  { id: 'NT-08', name: 'Vendor approved', channel: 'Email', trigger: 'Vendor approved', status: 'Active', subject: 'Welcome to Martify, {{store_name}}', body: 'Your store is approved. Sign in to Vendor Central to add your first products.' },
  { id: 'NT-09', name: 'Payout paid', channel: 'Email', trigger: 'Payout paid', status: 'Active', subject: 'Payout {{payout_id}} paid', body: 'We have paid {{payout_amount}} to your account ending {{account_last4}}.' },
  { id: 'NT-10', name: 'Low stock alert', channel: 'Email', trigger: 'Stock at alert level', status: 'Draft', subject: '{{product_name}} is running low', body: 'Only {{stock_level}} left. Send stock to the warehouse or update your inventory.' },
];

export const TEMPLATE_VARIABLES = ['first_name', 'order_id', 'order_total', 'otp', 'retail_point', 'collection_pin', 'hold_until', 'tracking_id', 'tracking_url', 'return_id', 'return_code', 'refund_amount', 'refund_method', 'store_name', 'payout_id', 'payout_amount', 'account_last4', 'product_name', 'stock_level'];

export const integrations = [
  { id: 'payfast', name: 'PayFast', purpose: 'Card and Instant EFT payments, refunds, wallet top-ups', environment: 'Sandbox', status: 'Connected', lastEvent: hoursAgo(0.2), webhook: 'https://api.martify.co.za/webhooks/payfast/itn' },
  { id: 'shipday', name: 'Shipday', purpose: 'Courier collection, delivery and proof of delivery', environment: 'Sandbox', status: 'Awaiting API key', lastEvent: null, webhook: 'https://api.martify.co.za/webhooks/shipday' },
  { id: 'email', name: 'Email provider', purpose: 'Order updates and email OTP', environment: '—', status: 'Not set up', lastEvent: null, webhook: null },
  { id: 'sms', name: 'SMS provider', purpose: 'Mobile OTP and collection notices (mocked until chosen)', environment: '—', status: 'Not set up', lastEvent: null, webhook: null },
];

export const apiKeys = [
  { id: 'KEY-01', name: 'Warehouse barcode scanners', prefix: 'mtf_live_7Hq2', scopes: ['inventory:write', 'shipments:write'], createdAt: hoursAgo(24 * 21), lastUsedAt: hoursAgo(0.4), status: 'Active' },
  { id: 'KEY-02', name: 'Reporting export (read only)', prefix: 'mtf_live_c91X', scopes: ['reports:read'], createdAt: hoursAgo(24 * 50), lastUsedAt: hoursAgo(30), status: 'Active' },
];

export const siteSettings = {
  announcement: { enabled: true, text: 'Free delivery on orders from R1 000 · Collect at a Retail Point near you', link: '/retail-points' },
  heroBanners: [
    { id: 'HB-1', title: 'One Day Only deals', subtitle: 'New deals every day at midnight', image: '/images/hero_marketplace.jpg', link: '/deals/one-day-only', active: true },
    { id: 'HB-2', title: 'Summer kitchen edit', subtitle: 'Stoneware, linens and coffee gear', image: '/images/interest_kitchen.jpg', link: '/category/home-and-kitchen', active: true },
    { id: 'HB-3', title: 'Studio audio from Klang', subtitle: 'Tested in Johannesburg', image: '/images/interest_electronics.jpg', link: '/vendors/klang-audio-lab', active: false },
  ],
  pages: [
    { id: 'terms', title: 'Terms and Conditions', path: '/terms', version: 'v1.2', updatedAt: '2026-11-20', status: 'Published' },
    { id: 'privacy', title: 'Privacy Policy (POPIA)', path: '/privacy', version: 'v1.1', updatedAt: '2026-11-20', status: 'Published' },
    { id: 'returns', title: 'Returns and Refunds Policy', path: '/returns-policy', version: 'v1.0', updatedAt: '2026-11-02', status: 'Published' },
    { id: 'vendor-agreement', title: 'Vendor Agreement', path: '/terms', version: 'v0.9', updatedAt: '2026-12-10', status: 'Draft' },
  ],
};

const ACTIONS = [
  ['Dana Keller', 'Super Admin', 'Approved vendor', 'Hearth & Brew'],
  ['Sipho Ndlovu', 'Marketplace Admin', 'Published product', 'Precision Pour-Over Kettle'],
  ['Priya Naidoo', 'Finance Admin', 'Released payout', 'PAY-2026-119 · R4 200.00'],
  ['Dana Keller', 'Super Admin', 'Changed commission rule', 'Electronics 7% → 6% from 1 Nov 2026'],
  ['Sipho Ndlovu', 'Marketplace Admin', 'Removed review', 'REV-571 (contact details)'],
  ['Priya Naidoo', 'Finance Admin', 'Manual wallet credit', 'WCU-10421 · R150.00 goodwill'],
  ['Dana Keller', 'Super Admin', 'Suspended vendor', 'Tanner & Oak'],
  ['Johan Pretorius', 'Warehouse Manager', 'Stock adjustment', 'KAL-ANC-001 −2 (damaged)'],
  ['Dana Keller', 'Super Admin', 'Invited staff member', 'Kagiso Molefe (Marketplace Admin)'],
  ['Dana Keller', 'Super Admin', 'Signed in', '2FA verified'],
  ['Unknown', '—', 'Failed sign-in', 'dana.keller@martify.co.za (3 attempts)'],
  ['Priya Naidoo', 'Finance Admin', 'Exported report', 'Payments reconciliation, Nov 2026'],
];
export const auditLogs = Array.from({ length: 36 }, (_, i) => {
  const [actor, role, action, target] = ACTIONS[i % ACTIONS.length];
  return { id: `AUD-${88420 - i}`, at: hoursAgo(i * 3.7 + 0.2), actor, role, action, target, ip: `196.${21 + (i % 4)}.${(i * 37) % 255}.x` };
});

/** 30 days of marketplace GMV (gross merchandise value), oldest first. */
export const gmvDaily = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(NOW - (29 - i) * 86400000);
  const weekend = [0, 6].includes(d.getDay());
  return { date: d.toISOString().slice(0, 10), amount: Math.round((weekend ? 21000 : 14000) + rand() * 9000 + i * 180) };
});
