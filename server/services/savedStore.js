/**
 * Saved items — SQLite-backed (Phase 08). Interface unchanged.
 *
 * A user's collection now persists. Scoping is enforced by the user_id column
 * on every query, and idempotent saves are enforced by the UNIQUE(user_id,
 * type, ref) constraint in the schema — saving the same thing twice is a no-op
 * at the database level, not just in application code.
 */

import { randomUUID } from 'node:crypto';
import { getDb } from '../db/db.js';

function hydrate(row) {
  return {
    id: row.id, type: row.type, ref: row.ref, title: row.title,
    summary: row.summary, meta: safeParse(row.meta), savedAt: row.saved_at,
  };
}

export const savedStore = {
  list(userId) {
    return getDb().prepare('SELECT * FROM saved_items WHERE user_id = ? ORDER BY saved_at DESC')
      .all(userId).map(hydrate);
  },

  add(userId, { type, ref, title, summary = null, meta = {} }) {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM saved_items WHERE user_id = ? AND type = ? AND ref = ?')
      .get(userId, type, ref);
    if (existing) return hydrate(existing);   // idempotent

    const item = {
      id: randomUUID(), type, ref, title, summary, meta, savedAt: new Date().toISOString(),
    };
    db.prepare(
      'INSERT INTO saved_items (id, user_id, type, ref, title, summary, meta, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(item.id, userId, type, ref, title, summary, JSON.stringify(meta), item.savedAt);
    return item;
  },

  remove(userId, itemId) {
    // Scoped by userId so one user can never delete another's item by id.
    return getDb().prepare('DELETE FROM saved_items WHERE id = ? AND user_id = ?')
      .run(itemId, userId).changes > 0;
  },

  count(userId) {
    return getDb().prepare('SELECT COUNT(*) AS n FROM saved_items WHERE user_id = ?').get(userId).n;
  },

  _clear() { getDb().prepare('DELETE FROM saved_items').run(); },
};

function safeParse(json) {
  try { return JSON.parse(json); } catch { return {}; }
}
