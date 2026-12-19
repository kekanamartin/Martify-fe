/**
 * Mock data for Vendor Central, seen as Klang Audio Lab (the vendor in the Stitch
 * designs). Amounts are ZAR. Commission and fee figures come from the recommended
 * defaults in docs/BUILD_PLAN.md and live in admin settings in production.
 * TODO: Replace with real API data (see services/vendorApi.js).
 */

export const VENDOR_ID = 'klang-audio-lab';

/** Marketplace commission by category (BUILD_PLAN "Recommended answers"). */
export const COMMISSION_RATES = {
  electronics: 0.06,
  appliances: 0.08,
  'home-and-kitchen': 0.12,
  'fashion-and-accessories': 0.15,
};

/** Full rate card as shown to vendors (covers categories not yet in the mock catalogue). */
export const RATE_CARD = [
  { label: 'Electronics', rate: 0.06 },
  { label: 'Appliances', rate: 0.08 },
  { label: 'Tools, Cleaning, Packaging, Automotive', rate: 0.1 },
  { label: 'Home & Kitchen, Furniture, Office, Garden, Personal Care, Baby & Kids, Sports', rate: 0.12 },
  { label: 'Fashion', rate: 0.15 },
];

/** Warehouse handling fee per unit by size band; storage free for 35 days, then R2 per item per week. */
export const WAREHOUSE_FEES = { small: 8, medium: 15, large: 30, freeStorageDays: 35, storagePerItemWeek: 2 };

export const PAYOUT_RULES = { minimum: 100, clearanceDays: 7, schedule: 'Weekly' };

/** Martify warehouses a vendor can send stock to. Gauteng launches first. */
export const WAREHOUSES = [
  { id: 'WH-GP-01', name: 'Gauteng Warehouse', city: 'Midrand', active: true },
  { id: 'WH-WC-01', name: 'Western Cape Warehouse', city: 'Cape Town', active: false },
  { id: 'WH-KZN-01', name: 'KwaZulu-Natal Warehouse', city: 'Durban', active: false },
];

export const vendorProfile = {
  id: VENDOR_ID,
  applicationId: 'VND-2025-0142',
  status: 'Approved',
  storeName: 'Klang Audio Lab',
  legalName: 'Klang Audio Lab (Pty) Ltd',
  registrationNo: '2019/482215/07',
  vatRegistered: true,
  vatNo: '4510298871',
  contactName: 'Thabo Mokoena',
  email: 'orders@klangaudio.co.za',
  phone: '+27 11 555 0192',
  category: 'electronics',
  dispatchAddress: { line1: '44 Juta St', line2: 'Unit 7', suburb: 'Braamfontein', city: 'Johannesburg', province: 'Gauteng', postalCode: '2001' },
  bank: { bankName: 'FNB', accountHolder: 'Klang Audio Lab (Pty) Ltd', accountType: 'Business cheque', branchCode: '250655', accountLast4: '7712', verified: true },
  documents: [
    { id: 'DOC-1', kind: 'cipc', type: 'CIPC company registration (CoR 14.3)', file: 'klang-cor14-3.pdf', status: 'Approved', uploadedAt: '2025-03-10' },
    { id: 'DOC-2', kind: 'id', type: 'Director ID document', file: 'director-id.jpg', status: 'Approved', uploadedAt: '2025-03-10' },
    { id: 'DOC-3', kind: 'bank', type: 'Bank confirmation letter', file: 'fnb-confirmation.pdf', status: 'Approved', uploadedAt: '2025-03-10' },
    { id: 'DOC-4', kind: 'vat', type: 'VAT registration certificate', file: 'vat-certificate.pdf', status: 'Approved', uploadedAt: '2025-03-11' },
    { id: 'DOC-5', kind: 'address', type: 'Proof of business address', file: 'lease-braamfontein.pdf', status: 'Expires soon', uploadedAt: '2025-03-11', expiresAt: '2027-01-31' },
  ],
};

/** Document types asked for at registration. Martin: "give option to upload all" (Q42). */
export const DOCUMENT_TYPES = [
  { value: 'cipc', label: 'CIPC company registration (CoR 14.3)', required: true, hint: 'Companies only' },
  { value: 'id', label: 'Director or owner ID document', required: true },
  { value: 'bank', label: 'Bank confirmation letter', required: true },
  { value: 'vat', label: 'VAT registration certificate', required: false, hint: 'Only if VAT registered' },
  { value: 'address', label: 'Proof of business address', required: true },
  { value: 'bbbee', label: 'B-BBEE certificate or affidavit', required: false },
];

/**
 * Vendor's listings. `fulfilment` is per product: 'warehouse' (Martify stores, picks and
 * ships) or 'vendor' (vendor packs; Shipday collects). Stock is split by location.
 */
export const vendorProducts = [
  { id: 'klang-studio-anc-headphones', status: 'Published', fulfilment: 'warehouse', vendorStock: 14, warehouseStock: 42, reserved: 3, lowStockAt: 10, sizeBand: 'small' },
  { id: 'roomsync-compact-speaker', status: 'Published', fulfilment: 'vendor', vendorStock: 4, warehouseStock: 0, reserved: 1, lowStockAt: 6, sizeBand: 'small' },
  { id: 'klang-headphone-stand-bundle', status: 'Published', fulfilment: 'warehouse', vendorStock: 0, warehouseStock: 7, reserved: 2, lowStockAt: 8, sizeBand: 'medium' },
  {
    id: 'klang-studio-monitor-pair',
    status: 'Draft',
    fulfilment: 'vendor',
    vendorStock: 18,
    warehouseStock: 0,
    reserved: 0,
    lowStockAt: 4,
    sizeBand: 'large',
    draft: {
      name: 'Studio Monitor Pair (Gen 2)', sku: 'KAL-MON-G2', barcode: '', categoryId: 'electronics', subcategoryId: 'speakers', brand: 'Klang',
      price: 6499, compareAt: null, weightKg: 9.4, dimensions: '52 × 34 × 30 cm', returnable: true,
      description: 'Active two-way studio monitors with 5-inch woofers and room correction.', images: ['/images/prod_speaker.jpg'],
      variants: [], highlights: [], specs: [],
    },
  },
];

/** Vendor sub-orders (customer shown by first name + initial only: POPIA minimum necessary). */
export const vendorOrders = [
  {
    id: 'MTF-89520-B', orderId: 'MTF-89520', placedAt: '2026-12-18T08:42:00+02:00', customer: 'Lindiwe K.', destination: 'Retail Point · Sandton Gadget Hub',
    fulfilment: 'vendor', status: 'Awaiting vendor processing', dispatchBy: '2026-12-18T17:00:00+02:00',
    items: [{ productId: 'roomsync-compact-speaker', sku: 'KAL-SPK-RSC', name: 'RoomSync Compact Speaker', variant: 'Midnight', qty: 1, price: 2149 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-18T08:43:00+02:00' }, { status: 'Awaiting vendor processing', at: '2026-12-18T08:43:00+02:00' }],
  },
  {
    id: 'MTF-89507-A', orderId: 'MTF-89507', placedAt: '2026-12-17T19:15:00+02:00', customer: 'Pieter v. W.', destination: 'Home delivery · Centurion, Gauteng',
    fulfilment: 'vendor', status: 'Processing', dispatchBy: '2026-12-18T17:00:00+02:00',
    items: [{ productId: 'roomsync-compact-speaker', sku: 'KAL-SPK-RSC', name: 'RoomSync Compact Speaker', variant: 'Chalk', qty: 2, price: 2149 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-17T19:16:00+02:00' }, { status: 'Awaiting vendor processing', at: '2026-12-17T19:16:00+02:00' }, { status: 'Processing', at: '2026-12-18T08:05:00+02:00' }],
  },
  {
    id: 'MTF-89451-A', orderId: 'MTF-89451', placedAt: '2026-12-14T10:24:00+02:00', customer: 'Claire B.', destination: 'Retail Point · Rosebank Corner Store',
    fulfilment: 'warehouse', status: 'Ready for collection', dispatchBy: null,
    items: [{ productId: 'klang-studio-anc-headphones', sku: 'KAL-ANC-001', name: 'Studio ANC Wireless Headphones', variant: 'Midnight Cobalt', qty: 1, price: 2399 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-14T10:25:12+02:00' }, { status: 'Packed', at: '2026-12-14T15:40:00+02:00' }, { status: 'Ready for collection', at: '2026-12-16T11:21:00+02:00' }],
  },
  {
    id: 'MTF-89398-A', orderId: 'MTF-89398', placedAt: '2026-12-12T13:02:00+02:00', customer: 'Ayesha P.', destination: 'Home delivery · Durbanville, Western Cape',
    fulfilment: 'vendor', status: 'Collected from vendor', dispatchBy: '2026-12-13T17:00:00+02:00',
    items: [{ productId: 'roomsync-compact-speaker', sku: 'KAL-SPK-RSC', name: 'RoomSync Compact Speaker', variant: 'Midnight', qty: 1, price: 2149 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-12T13:03:00+02:00' }, { status: 'Processing', at: '2026-12-13T09:00:00+02:00' }, { status: 'Ready for collection by courier', at: '2026-12-13T11:30:00+02:00' }, { status: 'Collected from vendor', at: '2026-12-13T15:10:00+02:00' }],
    shipdayRef: 'SHPD-55109421',
  },
  {
    id: 'MTF-89302-A', orderId: 'MTF-89302', placedAt: '2026-12-08T09:30:00+02:00', customer: 'Musa D.', destination: 'Retail Point · Braamfontein Print & Post',
    fulfilment: 'warehouse', status: 'Collected', dispatchBy: null,
    items: [{ productId: 'klang-headphone-stand-bundle', sku: 'KAL-BND-STD', name: 'Studio Headphones and Aluminium Stand Bundle', variant: 'Graphite', qty: 1, price: 2899 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-08T09:31:00+02:00' }, { status: 'Collected', at: '2026-12-11T16:40:00+02:00' }],
  },
  {
    id: 'MTF-89211-A', orderId: 'MTF-89211', placedAt: '2026-12-03T17:48:00+02:00', customer: 'Nomsa M.', destination: 'Home delivery · Pretoria, Gauteng',
    fulfilment: 'warehouse', status: 'Delivered', dispatchBy: null,
    items: [{ productId: 'klang-studio-anc-headphones', sku: 'KAL-ANC-001', name: 'Studio ANC Wireless Headphones', variant: 'Graphite', qty: 2, price: 2399 }],
    history: [{ status: 'Payment confirmed', at: '2026-12-03T17:49:00+02:00' }, { status: 'Delivered', at: '2026-12-06T12:15:00+02:00' }],
  },
];

/** Reasons a vendor may cancel an item (only out of stock, per the build plan). */
export const VENDOR_CANCEL_REASONS = ['Out of stock'];

export const inboundShipments = [
  { id: 'ASN-2026-0392', warehouseId: 'WH-GP-01', createdAt: '2026-12-08T10:00:00+02:00', expectedAt: '2026-12-10', status: 'Received', lines: [{ productId: 'klang-studio-anc-headphones', qty: 50, received: 50, damaged: 0 }] },
  { id: 'ASN-2026-0418', warehouseId: 'WH-GP-01', createdAt: '2026-12-15T09:20:00+02:00', expectedAt: '2026-12-19', status: 'Booked', lines: [{ productId: 'klang-headphone-stand-bundle', qty: 20, received: 0, damaged: 0 }] },
  { id: 'ASN-2026-0377', warehouseId: 'WH-GP-01', createdAt: '2026-11-28T14:00:00+02:00', expectedAt: '2026-12-01', status: 'Received with issues', lines: [{ productId: 'klang-studio-anc-headphones', qty: 30, received: 28, damaged: 2 }] },
];

export const vendorReturns = [
  {
    id: 'RET-4109', orderId: 'MTF-88912', productId: 'klang-studio-anc-headphones', name: 'Studio ANC Wireless Headphones', qty: 1, value: 2399,
    reason: 'Changed my mind / no longer needed', status: 'Inspected at DC', inspection: 'Unopened, resaleable', requestedAt: '2026-12-09T10:00:00+02:00', decision: null,
  },
  {
    id: 'RET-4071', orderId: 'MTF-88740', productId: 'roomsync-compact-speaker', name: 'RoomSync Compact Speaker', qty: 1, value: 2149,
    reason: 'Stopped working / faulty', status: 'In transit to DC', inspection: null, requestedAt: '2026-12-12T15:30:00+02:00', decision: null,
  },
  {
    id: 'RET-3940', orderId: 'MTF-87610', productId: 'roomsync-compact-speaker', name: 'RoomSync Compact Speaker', qty: 1, value: 2149,
    reason: 'Arrived damaged', status: 'Closed', inspection: 'Dented grille', requestedAt: '2026-11-20T09:00:00+02:00', decision: 'Damaged stock',
  },
];

export const vendorReviews = [
  { id: 'REV-551', productId: 'klang-studio-anc-headphones', customer: 'Claire B.', rating: 5, title: 'Quiet commute, all-day comfort', body: 'Noise cancelling is excellent on the Gautrain and the battery easily lasts the week.', at: '2026-10-28T09:00:00+02:00', reply: { body: 'Thank you Claire! Enjoy the quiet.', at: '2026-10-28T14:00:00+02:00' } },
  { id: 'REV-602', productId: 'roomsync-compact-speaker', customer: 'Jabu S.', rating: 4, title: 'Great sound, app needs work', body: 'Sound is full for the size. Pairing a second speaker took a few tries.', at: '2026-12-11T19:20:00+02:00', reply: null },
  { id: 'REV-615', productId: 'klang-headphone-stand-bundle', customer: 'Fatima A.', rating: 3, title: 'Stand is lovely, box was dented', body: 'Everything worked but the outer box arrived dented. The stand itself is beautiful.', at: '2026-12-15T08:45:00+02:00', reply: null },
];

/** Vendor wallet ledger, newest first. Sales settle net of commission once delivered + 7 days. */
export const vendorWallet = {
  available: 6420.5,
  pending: 9812.0,
  paidOutThisYear: 68940,
  transactions: [
    { id: 'VTX-9921', at: '2026-12-16T00:05:00+02:00', ref: 'MTF-89211-A', description: 'Sale settled (delivered 6 Dec)', type: 'Sale', gross: 4798, commission: -287.88, fees: -16, net: 4494.12 },
    { id: 'VTX-9902', at: '2026-12-15T00:05:00+02:00', ref: 'RET-3940', description: 'Refund for return RET-3940', type: 'Refund', gross: -2149, commission: 128.94, fees: 0, net: -2020.06 },
    { id: 'VTX-9888', at: '2026-12-15T09:00:00+02:00', ref: 'PAY-2026-119', description: 'Payout to FNB •••• 7712', type: 'Payout', gross: -4200, commission: 0, fees: 0, net: -4200 },
    { id: 'VTX-9860', at: '2026-12-12T00:05:00+02:00', ref: 'ASN-2026-0392', description: 'Warehouse handling, 50 units (small)', type: 'Warehouse fee', gross: 0, commission: 0, fees: -400, net: -400 },
    { id: 'VTX-9841', at: '2026-12-10T00:05:00+02:00', ref: 'MTF-88955-A', description: 'Sale settled (delivered 2 Dec)', type: 'Sale', gross: 6447, commission: -386.82, fees: -24, net: 6036.18 },
  ],
};

export const vendorPayouts = [
  { id: 'PAY-2026-119', requestedAt: '2026-12-14T10:00:00+02:00', paidAt: '2026-12-15T09:00:00+02:00', account: 'FNB •••• 7712', status: 'Paid', amount: 4200 },
  { id: 'PAY-2026-104', requestedAt: '2026-11-30T10:00:00+02:00', paidAt: '2026-12-01T09:00:00+02:00', account: 'FNB •••• 7712', status: 'Paid', amount: 6850 },
  { id: 'PAY-2026-097', requestedAt: '2026-11-16T10:00:00+02:00', paidAt: '2026-11-17T09:00:00+02:00', account: 'FNB •••• 7712', status: 'Paid', amount: 5120.4 },
];

/** Monthly commission statements. */
export const commissionStatements = [
  { period: '2026-12', label: 'December 2026 (to date)', gross: 38410, commission: -2304.6, warehouseFees: -560, refunds: -2149, inProgress: true },
  { period: '2026-11', label: 'November 2026', gross: 61270, commission: -3676.2, warehouseFees: -720, refunds: 0 },
  { period: '2026-10', label: 'October 2026', gross: 52990, commission: -3179.4, warehouseFees: -640, refunds: -2399 },
];

/** Promotions are proposed by the vendor and approved by Martify (Q26). */
export const vendorPromotions = [
  { id: 'PRM-311', type: "Today's Deal", productId: 'roomsync-compact-speaker', price: 2149, wasPrice: 2529, startsAt: '2026-12-15', endsAt: '2026-12-24', status: 'Live', fundedBy: 'Vendor', redemptions: 68 },
  { id: 'PRM-325', type: 'One Day Only', productId: 'klang-headphone-stand-bundle', price: 2899, wasPrice: 3699, startsAt: '2026-12-18', endsAt: '2026-12-18', status: 'Live', fundedBy: 'Vendor', redemptions: 14 },
  { id: 'PRM-330', type: 'Special Offer', productId: 'klang-studio-anc-headphones', price: 2199, wasPrice: 2399, startsAt: '2027-01-05', endsAt: '2027-01-31', status: 'Awaiting Martify approval', fundedBy: 'Vendor', redemptions: 0 },
];

export const vendorCoupons = [
  { code: 'KLANG15', description: '15% off Klang orders over R2 000', type: 'percent', value: 15, minSpend: 2000, endsAt: '2027-01-31', useLimit: 500, used: 29, status: 'Active', fundedBy: 'Vendor' },
];

export const vendorShipping = {
  dispatchCutoff: '14:00',
  handlingDays: 1,
  retailPointEnabled: true,
  homeDeliveryEnabled: true,
  collectionWindow: '09:00–16:00',
  packagingNotes: 'Speakers ship in original carton inside a branded outer box.',
  closedDates: ['2026-12-25', '2026-12-26', '2027-01-01'],
};

/** Daily gross sales (ZAR) for the last 30 days, oldest first, ending 18 Dec 2026. */
export const dailySales = [
  2149, 4798, 0, 2399, 6447, 2149, 4548, 2399, 0, 7197, 2899, 2149, 4798, 2399, 9596,
  2149, 0, 4548, 2899, 2399, 6447, 4298, 2149, 7197, 2899, 4798, 2399, 6547, 4298, 2149,
].map((amount, i) => {
  const d = new Date('2026-11-19T12:00:00+02:00');
  d.setDate(d.getDate() + i);
  return { date: d.toISOString().slice(0, 10), amount };
});

/** Per-product performance for reports (last 30 days). */
export const productPerformance = [
  { productId: 'klang-studio-anc-headphones', views: 4820, units: 21, revenue: 50379, retailPointShare: 0.62, returns: 1 },
  { productId: 'roomsync-compact-speaker', views: 2210, units: 9, revenue: 19341, retailPointShare: 0.44, returns: 2 },
  { productId: 'klang-headphone-stand-bundle', views: 1390, units: 5, revenue: 14495, retailPointShare: 0.4, returns: 0 },
];
