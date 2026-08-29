/**
 * Session store.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  DEMO IMPLEMENTATION — in-memory. Sessions do NOT survive a restart, so    │
 * │  a restart signs everyone out. Phase 09 moves this to a shared store       │
 * │  (Redis or a database table); the interface does not change.               │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * The design is a real opaque-token session, not a mock:
 *   · The token is 256 bits of CSPRNG output. It is the credential; it is not
 *     derived from the user and carries no data, so there is nothing in it to
 *     forge or tamper with.
 *   · It is looked up server-side on every request. Revocation is immediate —
 *     delete the record and the token is dead — which a self-contained JWT
 *     cannot offer without extra machinery.
 *   · Only the token ever reaches the browser, inside an HTTP-only cookie the
 *     page's JavaScript cannot read.
 */

import { randomBytes } from 'node:crypto';

const sessions = new Map();

/** How long a session lives. Refreshed on use (sliding expiry). */
const TTL_MS = 7 * 24 * 60 * 60 * 1000;   // 7 days

export const sessionStore = {
  /** Create a session for a user and return its opaque token. */
  create(userId) {
    const token = randomBytes(32).toString('base64url');   // 256 bits
    const now = Date.now();
    sessions.set(token, { userId, createdAt: now, expiresAt: now + TTL_MS });
    return token;
  },

  /**
   * Resolve a token to a userId, or null if it is unknown or expired. Expired
   * sessions are deleted on read, so the map does not accumulate dead entries
   * for tokens that are still being presented.
   */
  resolve(token) {
    if (!token) return null;
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt < Date.now()) {
      sessions.delete(token);
      return null;
    }
    // Sliding expiry: an active session keeps living.
    session.expiresAt = Date.now() + TTL_MS;
    return session.userId;
  },

  /** Revoke one session (sign-out). Idempotent. */
  destroy(token) {
    if (token) sessions.delete(token);
  },

  /** Revoke every session for a user (e.g. "sign out everywhere", password change). */
  destroyAllForUser(userId) {
    for (const [token, session] of sessions) {
      if (session.userId === userId) sessions.delete(token);
    }
  },

  get ttlMs() { return TTL_MS; },

  /** Test/dev helper. */
  _clear() { sessions.clear(); },
};
