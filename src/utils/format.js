/**
 * Formatting helpers. Martify trades in South African Rand (ZAR).
 */

const randFormatter = new Intl.NumberFormat('en-ZA', {
  style: 'currency',
  currency: 'ZAR',
  minimumFractionDigits: 2,
});

/**
 * Formats a number of rand, e.g. 1299 -> "R 1 299,00" (en-ZA locale).
 * We use the dot decimal style most SA online stores use: "R1 299.00".
 * @param {number} amount
 * @returns {string}
 */
export function formatRand(amount) {
  const value = Number(amount) || 0;
  const parts = randFormatter.formatToParts(value);
  const integer = parts
    .filter((p) => p.type === 'integer' || p.type === 'group')
    .map((p) => (p.type === 'group' ? '\u00a0' : p.value))
    .join('');
  const fraction = parts.find((p) => p.type === 'fraction')?.value ?? '00';
  return `${value < 0 ? '-' : ''}R${integer}.${fraction}`;
}

/** An amount taken off a price, with exactly one minus sign: -R79.60. Safe even if the amount arrives already negative. */
export function formatDeduction(value) {
  return `-${formatRand(Math.abs(Number(value) || 0))}`;
}

/** Martify operates on South African time; cut-offs and timestamps are shown in SAST. */
const TIME_ZONE = 'Africa/Johannesburg';

/**
 * Formats an ISO date for display in SAST, e.g. "18 Dec 2026".
 * @param {string|Date} date
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export function formatDate(date, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-ZA', { timeZone: TIME_ZONE, ...options }).format(new Date(date));
}

/** `YYYY-MM-DDTHH:mm` in South African time, for <input type="datetime-local">. Never uses the browser's own time zone. */
export function toSaInput(iso) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(iso ? new Date(iso) : new Date());
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${v.year}-${v.month}-${v.day}T${v.hour}:${v.minute}`;
}

/** The value of a datetime-local input (South African time) as an ISO string with the +02:00 offset. */
export function saInputToIso(value) {
  return new Date(`${value}:00+02:00`).toISOString();
}

/** "18 Dec 2026, 14:05" */
export function formatDateTime(date) {
  return formatDate(date, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Percentage saved between a compare-at price and the selling price. */
export function discountPercent(price, compareAt) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

/** Joins class names, skipping falsy values. */
export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

/** Pluralises a simple English noun. */
export function plural(count, noun, pluralNoun = `${noun}s`) {
  return `${count} ${count === 1 ? noun : pluralNoun}`;
}
