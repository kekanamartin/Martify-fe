/**
 * Commercial settings used by checkout. Values are the recommended defaults from
 * docs/BUILD_PLAN.md ("Recommended answers used until Martin confirms").
 * In production these come from the admin-editable settings table.
 * TODO: Replace with real API (GET /settings/public).
 */

export const settings = {
  currency: 'ZAR',
  vatRate: 0.15,
  /** Orders at or above this subtotal get free delivery. */
  freeDeliveryThreshold: 1000,
  /** Retail Points accept parcels up to this weight (kg); heavier = home delivery only. */
  retailPointMaxWeightKg: 20,
  /** Days a parcel is held at a Retail Point before it is returned. */
  retailPointHoldDays: 7,
  changeOfMindReturnDays: 7,
  faultyReturnMonths: 6,
  /** Wallet top-ups stay off until the Reserve Bank reply (see docs/CLIENT_COMMUNICATION.md). */
  walletTopUpEnabled: false,
  walletMaxBalance: 20000,
  /**
   * Placeholder weight-band delivery table until the Shipday price list arrives.
   * `home` = home delivery fee, `retailPoint` = Retail Point collection fee (null = not allowed).
   */
  deliveryBands: [
    { maxKg: 2, home: 99, retailPoint: 59 },
    { maxKg: 5, home: 129, retailPoint: 79 },
    { maxKg: 10, home: 169, retailPoint: 99 },
    { maxKg: 20, home: 229, retailPoint: 129 },
    { maxKg: Infinity, home: 349, retailPoint: null },
  ],
};

/** Mock coupon codes. `fundedBy` is recorded for later settlement (Module 2 plan). */
export const coupons = [
  { code: 'WELCOME10', type: 'percent', value: 10, minSpend: 500, endsAt: '2027-03-31', fundedBy: 'martify', label: '10% off your first order' },
  { code: 'MARTIFY150', type: 'fixed', value: 150, minSpend: 1500, endsAt: '2027-01-31', fundedBy: 'martify', label: 'R150 off orders over R1 500' },
  { code: 'KLANG15', type: 'percent', value: 15, minSpend: 0, endsAt: '2027-01-15', fundedBy: 'klang-audio-lab', vendorId: 'klang-audio-lab', label: '15% off Klang Audio Lab' },
];

/**
 * Company and contact details shown on the information pages. Values marked
 * "[to be confirmed]" are awaited from Martin (docs/BUILD_PLAN.md placeholders).
 * TODO: Replace with real API (GET /settings/public) once confirmed.
 */
export const company = {
  legalName: 'Martify Online Store (Pty) Ltd',
  registration: '[to be confirmed]',
  vatNumber: '[to be confirmed]',
  address: '[to be confirmed], Gauteng',
  supportEmail: 'support@martify.co.za',
  privacyEmail: 'privacy@martify.co.za',
  sellerEmail: 'sellers@martify.co.za',
  informationOfficer: '[to be confirmed]',
  supportHours: '[to be confirmed]',
  policiesUpdated: '2026-12-01',
};
