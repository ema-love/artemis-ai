/**
 * Session store — SQLite-backed (Phase 08). Interface unchanged.
 *
 * Sessions now survive a restart, so a deploy no longer signs everyone out.
 * The design is the same real opaque-token session: a 256-bit random token is
 * the credential and the row key; it is looked up on every request and can be
 * revoked instantly by deleting the row. Expiry slides on use. Expired rows are
 * cleaned up lazily on read and could be swept periodically in production.
 */

import { randomBytes } from 'node:crypto';
import { getDb } from '../db/db.js';

const TTL_MS = 7 * 24 * 60 * 60 * 1000;   // 7 days

export const sessionStore = {
  create(userId) {
    const token = randomBytes(32).toString('base64url');   // 256 bits
    const now = Date.now();
    getDb().prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .run(token, userId, now, now + TTL_MS);
    return token;
  },

  /** Resolve a token to a userId, sliding its expiry. Null if unknown/expired. */
  resolve(token) {
    if (!token) return null;
    const db = getDb();
    const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token);
    if (!row) return null;
    if (row.expires_at < Date.now()) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      return null;
    }
    db.prepare('UPDATE sessions SET expires_at = ? WHERE token = ?').run(Date.now() + TTL_MS, token);
    return row.user_id;
  },

  destroy(token) {
    if (token) getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
  },

  destroyAllForUser(userId) {
    getDb().prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  },

  get ttlMs() { return TTL_MS; },

  _clear() { getDb().prepare('DELETE FROM sessions').run(); },
};
