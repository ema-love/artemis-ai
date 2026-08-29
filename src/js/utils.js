/**
 * Small shared helpers. Nothing here knows about Artemis specifically — if a
 * function needs product knowledge it belongs in a service, not here.
 */

/** Crypto-backed id with a readable prefix, e.g. "msg_9f2c…". */
export function id(prefix = 'id') {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

/** Trailing-edge debounce. */
export function debounce(fn, wait = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Leading-edge throttle, for scroll and resize handlers. */
export function throttle(fn, interval = 100) {
  let last = 0;
  let queued;
  return (...args) => {
    const now = Date.now();
    if (now - last >= interval) {
      last = now;
      fn(...args);
      return;
    }
    clearTimeout(queued);
    queued = setTimeout(() => { last = Date.now(); fn(...args); }, interval - (now - last));
  };
}

/** 24-hour clock, matching the mono readouts elsewhere in the interface. */
export function formatTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Clamp to a range. Named because `Math.min(Math.max(…))` reads as noise. */
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Deep-ish structural clone, used to keep state snapshots immutable. */
export const clone = (value) => (typeof structuredClone === 'function'
  ? structuredClone(value)
  : JSON.parse(JSON.stringify(value)));

/**
 * Escape text for interpolation into markup.
 *
 * Prefer `textContent` — it cannot inject anything and needs no escaping.
 * This exists for the few places where a string must be built as HTML, and
 * it MUST be applied to anything that came from a user or from a model.
 */
export function escapeHTML(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
