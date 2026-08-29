/**
 * localStorage, wrapped.
 *
 * Two reasons this is not called directly:
 *
 *   1. Every access can throw. Private windows, blocked site data and quota
 *      exhaustion all raise rather than return null, and an uncaught throw in
 *      a preference read would take down whatever module was booting.
 *   2. It gives one place to enforce what may be stored. Preferences only —
 *      never tokens, passwords or anything that identifies a person. Session
 *      credentials belong in an HTTP-only cookie the browser cannot read.
 */

const available = (() => {
  try {
    const probe = '__artemis_probe__';
    localStorage.setItem(probe, probe);
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
})();

export function get(key, fallback = null) {
  if (!available) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    // Corrupt or hand-edited value. A bad preference is not worth an error.
    return fallback;
  }
}

export function set(key, value) {
  if (!available) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;   // quota, most likely
  }
}

export function remove(key) {
  if (!available) return;
  try { localStorage.removeItem(key); } catch { /* nothing useful to do */ }
}

export const isAvailable = () => available;
