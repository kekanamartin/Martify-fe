/**
 * Mock customer-account records: returns, refunds, wallet ledger, support tickets,
 * notifications and reviews for the signed-in customer (Claire Bennett).
 * Amounts are in ZAR and line up with the orders in mockUser.js.
 * TODO: Replace with real API data (see services/accountApi.js).
 */

/** Return reasons. `faulty` decides which return window applies (7 days vs 6 months). */
export const RETURN_REASONS = [
  { value: 'changed-mind', label: 'Changed my mind / no longer needed', faulty: false },
  { value: 'not-as-described', label: 'Colour or finish differs from the listing', faulty: true },
  { value: 'damaged', label: 'Arrived damaged', faulty: true },
  { value: 'faulty', label: 'Stopped working / faulty', faulty: true },
  { value: 'wrong-item', label: 'Wrong item received', faulty: true },
];

export const ITEM_CONDITIONS = ['Unopened in original packaging', 'Opened, unused with tags or box', 'Used', 'Damaged in transit'];

/** Return statuses in the order a return moves through them. */
export const RETURN_STEPS = ['Requested', 'Authorised', 'Dropped off', 'Received at DC', 'Inspected', 'Refunded'];

export const mockReturns = [
  {
    id: 'RET-4021',
    orderId: 'MTF-88207',
    requestedAt: '2026-12-15T09:12:00+02:00',
    status: 'Authorised',
    items: [{ productId: 'speckled-stoneware-set', name: 'Speckled Stoneware Set (4-Pc)', variant: 'Oat Speckle', qty: 1, price: 1149, vendorId: 'kiln-and-meadow' }],
    reason: 'damaged',
    condition: 'Damaged in transit',
    notes: 'Two side plates arrived chipped.',
    dropOff: { method: 'retail-point', retailPointId: 'RP-04' },
    refundTo: 'wallet',
    refundAmount: 1149,
    history: [
      { status: 'Requested', at: '2026-12-15T09:12:00+02:00' },
      { status: 'Authorised', at: '2026-12-15T11:40:00+02:00' },
    ],
  },
  {
    id: 'RET-3890',
    orderId: 'MTF-87540',
    requestedAt: '2026-11-09T09:00:00+02:00',
    status: 'Refunded',
    items: [{ productId: 'fluted-stoneware-vase', name: 'Fluted Stoneware Vase', variant: 'Chalk', qty: 1, price: 749, vendorId: 'kiln-and-meadow' }],
    reason: 'changed-mind',
    condition: 'Unopened in original packaging',
    notes: '',
    dropOff: { method: 'retail-point', retailPointId: 'RP-07' },
    refundTo: 'wallet',
    refundAmount: 808,
    history: [
      { status: 'Requested', at: '2026-11-09T09:00:00+02:00' },
      { status: 'Authorised', at: '2026-11-09T10:30:00+02:00' },
      { status: 'Dropped off', at: '2026-11-11T16:05:00+02:00' },
      { status: 'Received at DC', at: '2026-11-13T09:20:00+02:00' },
      { status: 'Inspected', at: '2026-11-14T15:00:00+02:00' },
      { status: 'Refunded', at: '2026-11-15T10:00:00+02:00' },
    ],
  },
];

export const mockRefunds = [
  { id: 'RFD-9041', returnId: 'RET-4021', orderId: 'MTF-88207', createdAt: '2026-12-15T11:40:00+02:00', destination: 'Martify Wallet', status: 'Pending', amount: 1149 },
  { id: 'RFD-8812', returnId: 'RET-3890', orderId: 'MTF-87540', createdAt: '2026-11-15T10:00:00+02:00', destination: 'Martify Wallet', status: 'Credited', amount: 808 },
  { id: 'RFD-8409', returnId: null, orderId: 'MTF-86120', createdAt: '2026-10-19T14:22:00+02:00', destination: 'Original card (PayFast)', status: 'Settled', amount: 349 },
];

/**
 * Wallet ledger, newest first. `balance` is the running balance after the entry.
 * Deposits from top-ups are not transferable or refundable (BUILD_PLAN Module 4).
 */
export const mockWalletTransactions = [
  { id: 'WTX-30418', at: '2026-11-28T18:03:00+02:00', description: 'Applied to order MTF-88207', type: 'Checkout spend', amount: -358, balance: 450 },
  { id: 'WTX-30102', at: '2026-11-15T10:00:00+02:00', description: 'Refund for return RET-3890', type: 'Refund credit', amount: 808, balance: 808 },
];

export const mockTickets = [
  {
    id: 'TKT-1094',
    subject: 'Can my Rosebank collection be held for longer?',
    category: 'delivery',
    orderId: 'MTF-89451',
    status: 'Awaiting your reply',
    createdAt: '2026-12-16T10:30:00+02:00',
    updatedAt: '2026-12-16T11:12:00+02:00',
    messages: [
      { id: 'm1', from: 'customer', author: 'Claire Bennett', at: '2026-12-16T10:30:00+02:00', body: "Hi, I'm travelling until Monday. Can the Rosebank Corner Store hold my parcel a few extra days?" },
      { id: 'm2', from: 'staff', author: 'Lerato M.', role: 'Martify Support', at: '2026-12-16T11:12:00+02:00', body: "Hi Claire, we've extended the hold on order MTF-89451 to 23 December. Your collection PIN stays the same. Is there anything else we can help with?" },
    ],
  },
  {
    id: 'TKT-1042',
    subject: 'Chipped plates in stoneware set',
    category: 'returns',
    orderId: 'MTF-88207',
    status: 'Resolved',
    createdAt: '2026-12-14T08:20:00+02:00',
    updatedAt: '2026-12-15T11:40:00+02:00',
    messages: [
      { id: 'm1', from: 'customer', author: 'Claire Bennett', at: '2026-12-14T08:20:00+02:00', body: 'Two of the side plates arrived chipped. Photos attached.', attachments: ['plates-1.jpg', 'plates-2.jpg'] },
      { id: 'm2', from: 'staff', author: 'Sipho N.', role: 'Martify Support', at: '2026-12-15T11:40:00+02:00', body: 'Sorry about that. We have authorised return RET-4021. Drop it at any Retail Point and the refund goes to your wallet once it is inspected.' },
    ],
  },
];

export const TICKET_CATEGORIES = [
  { value: 'delivery', label: 'Delivery & Retail Point collection' },
  { value: 'returns', label: 'Returns & refunds' },
  { value: 'wallet', label: 'Martify Wallet & billing' },
  { value: 'product', label: 'Product quality or vendor issue' },
  { value: 'account', label: 'My account & privacy' },
];

export const mockNotifications = [
  { id: 'N-7', at: '2026-12-16T11:21:00+02:00', kind: 'collection', read: false, title: 'Order MTF-89451 is ready for collection', body: 'Collect at Rosebank Corner Store with PIN 482 913. Held until 23 December.', to: '/account/orders/MTF-89451/tracking', cta: 'View collection pass' },
  { id: 'N-6', at: '2026-12-16T11:12:00+02:00', kind: 'support', read: false, title: 'Martify Support replied to TKT-1094', body: 'Your collection hold has been extended.', to: '/account/tickets/TKT-1094', cta: 'Read reply' },
  { id: 'N-5', at: '2026-12-15T11:40:00+02:00', kind: 'return', read: false, title: 'Return RET-4021 is authorised', body: 'Drop it off at any Martify Retail Point. Show the return code at the counter.', to: '/account/returns/RET-4021', cta: 'View return pass' },
  { id: 'N-4', at: '2026-12-14T09:00:00+02:00', kind: 'price-drop', read: true, title: 'Price drop: Architectural LED Desk Lamp (-26%)', body: 'Now R1 599 (was R2 149) from Atelier Brass Co.', to: '/account/wishlist', cta: 'View wishlist' },
  { id: 'N-3', at: '2026-12-13T12:22:00+02:00', kind: 'order', read: true, title: 'Order MTF-89104 was delivered', body: 'Enjoy your Precision Pour-Over Kettle. Tell other shoppers what you think.', to: '/account/reviews', cta: 'Write a review' },
  { id: 'N-2', at: '2026-11-15T10:00:00+02:00', kind: 'wallet', read: true, title: 'R808.00 credited to your Martify Wallet', body: 'Refund for return RET-3890 is available at checkout.', to: '/account/wallet', cta: 'View wallet' },
];

/** Notification preferences (email for updates, SMS for OTPs and collection notices). */
export const mockPreferences = {
  smsCollection: true,
  emailOrderUpdates: true,
  priceDrops: true,
  oneDayOnlyDigest: false,
  marketing: true,
};

export const mockReviews = [
  { id: 'REV-551', productId: 'klang-studio-anc-headphones', orderId: 'MTF-86120', rating: 5, title: 'Quiet commute, all-day comfort', body: 'Noise cancelling is excellent on the Gautrain and the battery easily lasts the week.', publishedAt: '2026-10-28T09:00:00+02:00', helpful: 14, status: 'Published' },
  { id: 'REV-538', productId: 'fluted-stoneware-vase', orderId: 'MTF-87540', rating: 4, title: 'Beautiful glaze', body: 'Lovely piece, just a little smaller than I expected, so I returned it.', publishedAt: '2026-11-10T12:00:00+02:00', helpful: 6, status: 'Published' },
];
