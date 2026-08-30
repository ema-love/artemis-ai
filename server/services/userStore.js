/**
 * User store — now SQLite-backed (Phase 08).
 *
 * The interface is unchanged from the in-memory version, which is the whole
 * point of the store seam: authService and the dashboard controllers call the
 * same methods and did not move. Only the body changed — rows instead of a Map.
 *
 * A stored user still carries only a scrypt hash, never a plaintext password.
 * Preferences are a JSON blob (non-sensitive only). Email is the identity,
 * matched case-insensitively via the email_lower column.
 */

import { randomUUID } from 'node:crypto';
import { getDb } from '../db/db.js';

const DEFAULT_PREFS = { onboarded: false, interests: [], responseStyle: null, reducedMotion: false };

/** Turn a DB row into the internal user object (preferences parsed). */
function hydrate(row) {
  if (!row) return null;
  let preferences = DEFAULT_PREFS;
  try { preferences = { ...DEFAULT_PREFS, ...JSON.parse(row.preferences) }; } catch { /* keep default */ }
  return {
    id: row.id, name: row.name, email: row.email,
    passwordHash: row.password_hash, createdAt: row.created_at, preferences,
  };
}

export const userStore = {
  findByEmail(email) {
    const row = getDb().prepare('SELECT * FROM users WHERE email_lower = ?')
      .get(String(email).trim().toLowerCase());
    return hydrate(row);
  },

  findById(id) {
    return hydrate(getDb().prepare('SELECT * FROM users WHERE id = ?').get(id));
  },

  /**
   * Create a user. Caller passes an ALREADY-HASHED password, so this store
   * never sees plaintext. The UNIQUE constraint on email_lower is the
   * authoritative duplicate guard — a race that slips past the app-level check
   * still cannot create two accounts for one email.
   */
  create({ name, email, passwordHash }) {
    const emailLower = String(email).trim().toLowerCase();
    if (this.findByEmail(emailLower)) {
      throw new Error('A user with that email already exists.');
    }
    const user = {
      id: randomUUID(), name: name.trim(), email: email.trim(),
      passwordHash, createdAt: new Date().toISOString(), preferences: { ...DEFAULT_PREFS },
    };
    getDb().prepare(
      `INSERT INTO users (id, name, email, email_lower, password_hash, preferences, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(user.id, user.name, user.email, emailLower, passwordHash,
      JSON.stringify(user.preferences), user.createdAt);
    return user;
  },

  updateProfile(id, { name }) {
    if (typeof name === 'string' && name.trim()) {
      getDb().prepare('UPDATE users SET name = ? WHERE id = ?').run(name.trim(), id);
    }
    return this.findById(id);
  },

  setPreferences(id, patch) {
    const user = this.findById(id);
    if (!user) return null;
    const allowed = ['onboarded', 'interests', 'responseStyle', 'reducedMotion'];
    const next = { ...user.preferences };
    for (const key of allowed) if (key in patch) next[key] = patch[key];
    getDb().prepare('UPDATE users SET preferences = ? WHERE id = ?').run(JSON.stringify(next), id);
    return next;
  },

  /**
   * Delete a user and everything they own. The schema's ON DELETE CASCADE means
   * their sessions, conversations, messages and saved items go with them in one
   * statement — no orphans, no manual cleanup (MP06 §68).
   */
  delete(id) {
    const result = getDb().prepare('DELETE FROM users WHERE id = ?').run(id);
    return result.changes > 0;
  },

  /** Test helper: cascades to every owned row. */
  _clear() { getDb().prepare('DELETE FROM users').run(); },
};

/**
 * Strip a user to what is safe to send to the browser — never the password
 * hash. Every path that returns a user goes through this.
 */
export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id, name: user.name, email: user.email, createdAt: user.createdAt,
    preferences: user.preferences ?? { ...DEFAULT_PREFS },
  };
}
