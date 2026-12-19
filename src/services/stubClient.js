/**
 * Shared helpers for the mock service layer. Every stub resolves after a short,
 * slightly random delay so loading states can be seen and tested.
 * TODO: Replace with a real HTTP client (fetch wrapper with auth + error mapping).
 */

/** Simulated network latency (ms). Set VITE_STUB_LATENCY=0 to turn it off. */
export const LATENCY = Number(import.meta.env.VITE_STUB_LATENCY ?? 350);

/**
 * Resolves with a deep copy of `value` after a short delay.
 * @template T
 * @param {T} value
 * @param {number} [ms]
 * @returns {Promise<T>}
 */
export function respond(value, ms = LATENCY) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(value)), ms + Math.random() * (ms / 2));
  });
}

/** Rejects after a delay, shaped like an API error. */
export function fail(message, status = 400, ms = LATENCY) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(Object.assign(new Error(message), { status })), ms);
  });
}
