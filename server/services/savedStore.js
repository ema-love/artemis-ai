/**
 * Saved items — a user's personal collection.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  DEMO IMPLEMENTATION — in-memory, lost on restart. Phase 08's persistence │
 * │  swaps the body; the interface stays.                                     │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * Every item is scoped to a userId. Nothing here trusts a client-supplied id —
 * the routes pass the authenticated user's id, and cross-user access is
 * structurally impossible because the map is keyed by owner.
 *
 * An item is a small reference to something worth keeping (a field note, a
 * district, a piece of security advice), not a copy of a whole conversation.
 */

import { randomUUID } from 'node:crypto';

/** userId -> Map(itemId -> item) */
const byUser = new Map();

const bucket = (userId) => {
  if (!byUser.has(userId)) byUser.set(userId, new Map());
  return byUser.get(userId);
};

export const savedStore = {
  list(userId) {
    return [...bucket(userId).values()].sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  },

  /**
   * Save an item. `ref` identifies what is being saved so a duplicate save is
   * idempotent (saving the same field note twice keeps one entry).
   */
  add(userId, { type, ref, title, summary, meta = {} }) {
    const items = bucket(userId);
    const existing = [...items.values()].find((i) => i.type === type && i.ref === ref);
    if (existing) return existing;
    const item = {
      id: randomUUID(), type, ref, title, summary, meta,
      savedAt: new Date().toISOString(),
    };
    items.set(item.id, item);
    return item;
  },

  remove(userId, itemId) {
    return bucket(userId).delete(itemId);
  },

  count(userId) { return bucket(userId).size; },

  _clear() { byUser.clear(); },
};
