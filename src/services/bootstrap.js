/**
 * Loads live reference data before the first render: public commercial settings and
 * the category tree. Many components import `settings`, `categories` and
 * `WAREHOUSE_FEES` directly, so this fills those shared objects in place with the
 * values from the API (the admin-editable settings table). If the API is down the
 * bundled defaults stay, and the pages still render.
 */
import { http } from './http';
import { resetCatalogueCache } from './catalogueCache';
import { settings } from '../data/mockSettings';
import { categories, categoryById, featuredInterests } from '../data/mockCategories';
import { COMMISSION_RATES, PAYOUT_RULES, RATE_CARD, WAREHOUSE_FEES } from '../data/mockVendorPortal';

export const bootState = { apiOnline: false, error: null };

function applySettings(s) {
  const pick = (k, fallback) => (s[k] !== undefined ? s[k] : fallback);
  Object.assign(settings, {
    vatRate: pick('tax.vat_rate', settings.vatRate * 100) / 100,
    freeDeliveryThreshold: pick('delivery.free_threshold', settings.freeDeliveryThreshold),
    retailPointMaxWeightKg: pick('retail_point.max_parcel_kg', settings.retailPointMaxWeightKg),
    retailPointHoldDays: pick('retail_point.hold_days', settings.retailPointHoldDays),
    changeOfMindReturnDays: pick('returns.change_of_mind_days', settings.changeOfMindReturnDays),
    faultyReturnMonths: pick('returns.faulty_months', settings.faultyReturnMonths),
    walletTopUpEnabled: pick('wallet.top_up_enabled', settings.walletTopUpEnabled),
    walletMaxBalance: pick('wallet.max_balance', settings.walletMaxBalance),
    deliveryBands: (pick('delivery.weight_bands', null) ?? settings.deliveryBands).map((b) => ({ ...b, maxKg: b.maxKg ?? Infinity })),
    supportCategories: pick('support.ticket_categories', undefined),
    coolingOffDays: pick('checkout.cooling_off_days', 7),
    banners: pick('website.banners', []),
    homepage: pick('website.homepage', {}),
    commissionRates: pick('commission.category_rates', {}),
    defaultCommission: pick('commission.default_rate', 12),
  });
  Object.assign(WAREHOUSE_FEES, {
    small: pick('warehouse.handling_fee_small', WAREHOUSE_FEES.small),
    medium: pick('warehouse.handling_fee_medium', WAREHOUSE_FEES.medium),
    large: pick('warehouse.handling_fee_large', WAREHOUSE_FEES.large),
    freeStorageDays: pick('warehouse.storage_free_days', WAREHOUSE_FEES.freeStorageDays),
    storagePerItemWeek: pick('warehouse.storage_fee_per_item_week', WAREHOUSE_FEES.storagePerItemWeek),
  });
  Object.assign(PAYOUT_RULES, {
    minimum: pick('payout.minimum', PAYOUT_RULES.minimum),
    clearanceDays: pick('payout.clearance_days', PAYOUT_RULES.clearanceDays),
    schedule: pick('payout.frequency', PAYOUT_RULES.schedule),
  });
  const rates = s['commission.category_rates'];
  if (rates) {
    for (const k of Object.keys(COMMISSION_RATES)) delete COMMISSION_RATES[k];
    for (const [k, v] of Object.entries(rates)) COMMISSION_RATES[k] = v / 100;
    const label = (r) => Object.keys(rates).filter((k) => rates[k] === r).map((k) => categoryById[k]?.name ?? k).join(', ');
    RATE_CARD.splice(0, RATE_CARD.length, ...[...new Set(Object.values(rates))].sort((a, b) => a - b).map((r) => ({ label: label(r), rate: r / 100 })));
  }
}

function applyCategories(items) {
  categories.splice(0, categories.length, ...items);
  for (const k of Object.keys(categoryById)) delete categoryById[k];
  for (const c of items) categoryById[c.id] = c;
  // Keep the four editorial "Shop by interest" cards pointing at categories that exist.
  const withImages = items.filter((c) => c.image).map((c) => c.id);
  featuredInterests.splice(0, featuredInterests.length, ...[...featuredInterests.filter((id) => categoryById[id]), ...withImages].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4));
}

/** Re-reads categories (after an admin edits them). */
export async function reloadCategories() {
  const cats = await http.get('/categories');
  applyCategories(cats.items);
  return cats.items;
}

export async function bootstrap() {
  try {
    const [s, cats] = await Promise.all([http.get('/settings/public'), http.get('/categories')]);
    applyCategories(cats.items);
    applySettings(s);
    resetCatalogueCache();
    bootState.apiOnline = true;
  } catch (err) {
    bootState.error = err;
    // eslint-disable-next-line no-console
    console.warn('Martify API not reachable; showing bundled sample data.', err);
  }
}
