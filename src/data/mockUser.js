/**
 * Mock signed-in customer and their history. The name matches the Stitch designs.
 * TODO: Replace with real API (GET /me, GET /me/orders, ...).
 */

export const mockUser = {
  id: 'CUS-10482',
  firstName: 'Claire',
  lastName: 'Bennett',
  email: 'claire.bennett@example.co.za',
  mobile: '+27 82 555 0148',
  memberSince: '2024-04-11',
  emailVerified: true,
  mobileVerified: true,
  marketingConsent: true,
  walletBalance: 450,
  addresses: [
    { id: 'addr-1', label: 'Home', recipient: 'Claire Bennett', line1: '14 Jan Smuts Ave', line2: 'Unit 3', suburb: 'Parktown', city: 'Johannesburg', province: 'Gauteng', postalCode: '2193', phone: '+27 82 555 0148', isDefault: true },
    { id: 'addr-2', label: 'Work', recipient: 'Claire Bennett', line1: '90 Rivonia Rd', line2: '4th Floor', suburb: 'Sandton', city: 'Johannesburg', province: 'Gauteng', postalCode: '2196', phone: '+27 82 555 0148', isDefault: false },
  ],
  preferredRetailPointId: 'RP-04',
};

/**
 * Past orders. Each master order is split into vendor sub-orders, each with its own
 * fulfilment method, tracking number and status (Module 2 rule).
 */
export const mockOrders = [
  {
    id: 'MTF-89451',
    placedAt: '2026-12-14T10:24:00+02:00',
    status: 'Ready for collection',
    fulfilment: 'retail-point',
    retailPointId: 'RP-04',
    payment: { method: 'PayFast · Instant EFT', reference: 'PF-1928374', status: 'Payment confirmed' },
    totals: { subtotal: 3298, discount: 0, delivery: 0, vat: 430.17, total: 3298 },
    subOrders: [
      {
        id: 'MTF-89451-A',
        vendorId: 'klang-audio-lab',
        fulfilment: 'warehouse',
        tracking: 'MTFGP7730214',
        status: 'Ready for collection',
        items: [{ productId: 'klang-studio-anc-headphones', name: 'Studio ANC Wireless Headphones', variant: 'Midnight Cobalt', qty: 1, price: 2399 }],
        history: [
          { status: 'Pending payment', at: '2026-12-14T10:24:00+02:00' },
          { status: 'Payment confirmed', at: '2026-12-14T10:25:12+02:00' },
          { status: 'Picking', at: '2026-12-14T13:02:00+02:00' },
          { status: 'Packed', at: '2026-12-14T15:40:00+02:00' },
          { status: 'Dispatched to DC', at: '2026-12-15T08:10:00+02:00' },
          { status: 'Received at DC', at: '2026-12-15T12:30:00+02:00' },
          { status: 'Dispatched to Retail Point', at: '2026-12-16T07:45:00+02:00' },
          { status: 'Received at Retail Point', at: '2026-12-16T11:20:00+02:00' },
          { status: 'Ready for collection', at: '2026-12-16T11:21:00+02:00' },
        ],
      },
      {
        id: 'MTF-89451-B',
        vendorId: 'loom-and-loom',
        fulfilment: 'warehouse',
        tracking: 'MTFGP7730215',
        status: 'Ready for collection',
        items: [{ productId: 'waffle-organic-cotton-throw', name: 'Waffle Organic Cotton Throw', variant: 'Warm Terracotta', qty: 1, price: 899 }],
        history: [
          { status: 'Payment confirmed', at: '2026-12-14T10:25:12+02:00' },
          { status: 'Ready for collection', at: '2026-12-16T11:21:00+02:00' },
        ],
      },
    ],
    collectionOtp: '482913',
  },
  {
    id: 'MTF-89104',
    placedAt: '2026-12-10T19:12:00+02:00',
    status: 'Delivered',
    fulfilment: 'home',
    addressId: 'addr-2',
    address: { recipient: 'Claire Bennett', line1: '90 Rivonia Rd', line2: '4th Floor', suburb: 'Sandton', city: 'Johannesburg', province: 'Gauteng', postalCode: '2196' },
    payment: { method: 'PayFast · Capitec Pay', reference: 'PF-1911460', status: 'Payment confirmed' },
    totals: { subtotal: 1749, discount: 0, delivery: 0, vat: 228.13, total: 1749 },
    subOrders: [
      {
        id: 'MTF-89104-A',
        vendorId: 'hearth-and-brew',
        fulfilment: 'warehouse',
        tracking: 'MTFGP7724480',
        status: 'Delivered',
        items: [{ productId: 'precision-pour-over-kettle', name: 'Precision Pour-Over Kettle', variant: 'Matte Black', qty: 1, price: 1749 }],
        history: [
          { status: 'Payment confirmed', at: '2026-12-10T19:13:00+02:00' },
          { status: 'Picking', at: '2026-12-11T08:30:00+02:00' },
          { status: 'Packed', at: '2026-12-11T10:05:00+02:00' },
          { status: 'Out for delivery', at: '2026-12-13T07:50:00+02:00' },
          { status: 'Delivered', at: '2026-12-13T12:22:00+02:00' },
        ],
      },
    ],
  },
  {
    id: 'MTF-88207',
    placedAt: '2026-11-28T18:02:00+02:00',
    status: 'Delivered',
    fulfilment: 'home',
    addressId: 'addr-1',
    payment: { method: 'Wallet + PayFast · Card', reference: 'PF-1876112', status: 'Payment confirmed' },
    totals: { subtotal: 1149, discount: 0, delivery: 129, vat: 166.7, wallet: 358, total: 920 },
    subOrders: [
      {
        id: 'MTF-88207-A',
        vendorId: 'kiln-and-meadow',
        fulfilment: 'vendor',
        tracking: 'SHPD-55102938',
        status: 'Delivered',
        items: [{ productId: 'speckled-stoneware-set', name: 'Speckled Stoneware Set (4-Pc)', variant: 'Oat Speckle', qty: 1, price: 1149 }],
        history: [
          { status: 'Payment confirmed', at: '2026-11-28T18:03:00+02:00' },
          { status: 'Awaiting vendor processing', at: '2026-11-28T18:03:00+02:00' },
          { status: 'Processing', at: '2026-11-29T09:00:00+02:00' },
          { status: 'Collected from vendor', at: '2026-11-30T10:15:00+02:00' },
          { status: 'Out for delivery', at: '2026-12-02T08:05:00+02:00' },
          { status: 'Delivered', at: '2026-12-02T13:48:00+02:00' },
        ],
      },
    ],
  },
  {
    id: 'MTF-87540',
    placedAt: '2026-11-03T09:41:00+02:00',
    status: 'Refunded',
    fulfilment: 'retail-point',
    retailPointId: 'RP-07',
    payment: { method: 'PayFast · Card', reference: 'PF-1799020', status: 'Refunded to wallet' },
    totals: { subtotal: 749, discount: 0, delivery: 59, vat: 105.39, total: 808 },
    subOrders: [
      {
        id: 'MTF-87540-A',
        vendorId: 'kiln-and-meadow',
        fulfilment: 'vendor',
        tracking: 'MTFGP7701177',
        status: 'Refunded',
        items: [{ productId: 'fluted-stoneware-vase', name: 'Fluted Stoneware Vase', variant: 'Chalk', qty: 1, price: 749 }],
        history: [
          { status: 'Collected by customer', at: '2026-11-08T12:00:00+02:00' },
          { status: 'Return requested', at: '2026-11-09T09:00:00+02:00' },
          { status: 'Returned', at: '2026-11-14T15:00:00+02:00' },
          { status: 'Refunded', at: '2026-11-15T10:00:00+02:00' },
        ],
      },
    ],
  },
];

/** The 22 statuses from the specification plus the 5 extra ones agreed in Q36. */
export const ORDER_STATUSES = [
  'Pending payment', 'Payment confirmed', 'Awaiting vendor processing', 'Processing', 'Ready for collection by courier',
  'Collected from vendor', 'Received at warehouse', 'Picking', 'Packed', 'Dispatched to DC', 'Received at DC',
  'Dispatched to Retail Point', 'Received at Retail Point', 'Ready for collection', 'Out for delivery', 'Delivered',
  'Collected by customer', 'Return requested', 'Return in transit', 'Returned', 'Refunded', 'Cancelled',
  'Payment failed', 'Delivery failed', 'Returned to sender', 'Partially returned', 'Partially refunded',
];
