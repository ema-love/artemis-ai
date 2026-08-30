/**
 * Conversation store — SQLite-backed (Phase 08). Interface unchanged.
 *
 * Conversations and their messages now persist, so history survives a restart
 * and belongs durably to a user. A conversation is a row in `conversations`;
 * its turns are rows in `messages`, ordered by `seq`. The demo's per-process
 * memory cap is gone — a database does not need one.
 *
 * The context strategy (bounded history for the model) is unchanged and still
 * lives here in getHistoryForModel: never send the whole history, cap by
 * message count and character budget.
 */

import { randomUUID } from 'node:crypto';
import { getDb, transaction } from '../db/db.js';

export const conversationStore = {
  create({ userId = null, agent }) {
    const now = new Date().toISOString();
    const conversation = {
      id: randomUUID(), userId, agent, title: null, createdAt: now, updatedAt: now, messages: [],
    };
    getDb().prepare(
      'INSERT INTO conversations (id, user_id, agent, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(conversation.id, userId, agent, null, now, now);
    return conversation;
  },

  /** Full conversation with its messages, oldest first. Null if unknown. */
  get(id) {
    const row = getDb().prepare('SELECT * FROM conversations WHERE id = ?').get(id);
    if (!row) return null;
    const messages = getDb().prepare(
      'SELECT id, role, content, metadata, created_at FROM messages WHERE conversation_id = ? ORDER BY seq',
    ).all(id).map((m) => ({
      id: m.id, role: m.role, content: m.content, timestamp: m.created_at,
      metadata: safeParse(m.metadata),
    }));
    return {
      id: row.id, userId: row.user_id, agent: row.agent, title: row.title,
      createdAt: row.created_at, updatedAt: row.updated_at, messages,
    };
  },

  /** Update the lens a conversation is on (a user switched agents mid-chat). */
  setAgent(id, agent) {
    getDb().prepare('UPDATE conversations SET agent = ? WHERE id = ?').run(agent, id);
  },

  /**
   * Append a message. Role is constrained to user|assistant — a client can
   * never write a `system` turn, which keeps prompt injection out of the
   * conversation model. Recording the message, bumping updated_at and setting
   * the title from the first user turn happen in one transaction.
   */
  addMessage(id, { role, content, metadata = {} }) {
    if (role !== 'user' && role !== 'assistant') {
      throw new Error(`Refusing to store message with role "${role}".`);
    }
    const db = getDb();
    return transaction(() => {
      const nextSeq = (db.prepare('SELECT COALESCE(MAX(seq), 0) AS m FROM messages WHERE conversation_id = ?')
        .get(id).m) + 1;
      const message = {
        id: randomUUID(), role, content, timestamp: new Date().toISOString(), metadata,
      };
      db.prepare(
        'INSERT INTO messages (id, conversation_id, role, content, metadata, created_at, seq) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(message.id, id, role, content, JSON.stringify(metadata), message.timestamp, nextSeq);

      db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(message.timestamp, id);

      // Title from the first user message, if not set yet.
      if (role === 'user') {
        const conv = db.prepare('SELECT title FROM conversations WHERE id = ?').get(id);
        if (conv && !conv.title) {
          const title = content.slice(0, 60) + (content.length > 60 ? '…' : '');
          db.prepare('UPDATE conversations SET title = ? WHERE id = ?').run(title, id);
        }
      }
      return message;
    });
  },

  /**
   * Recent turns for the model, oldest first, bounded by count and characters.
   * Fetches a little more than needed, then trims from the oldest end to fit
   * the character budget — the same strategy as before, in SQL.
   */
  getHistoryForModel(id, { maxMessages, maxChars }) {
    const rows = getDb().prepare(
      'SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY seq DESC LIMIT ?',
    ).all(id, maxMessages);   // newest-first, capped by count

    const turns = [];
    let chars = 0;
    for (const row of rows) {                 // walk newest → oldest
      if (chars + row.content.length > maxChars) break;
      turns.push({ role: row.role === 'assistant' ? 'model' : 'user', text: row.content });
      chars += row.content.length;
    }
    return turns.reverse();                    // oldest-first for the model
  },

  /** A user's conversations, newest first, as lightweight summaries. */
  listForUser(userId, { limit = 50 } = {}) {
    if (!userId) return [];
    const rows = getDb().prepare(
      `SELECT c.id, c.agent, c.title, c.created_at, c.updated_at,
              (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
              (SELECT content FROM messages m WHERE m.conversation_id = c.id AND m.role = 'user' ORDER BY seq LIMIT 1) AS preview
       FROM conversations c
       WHERE c.user_id = ?
       ORDER BY c.updated_at DESC
       LIMIT ?`,
    ).all(userId, limit);
    return rows.map((r) => ({
      id: r.id, agent: r.agent, title: r.title, createdAt: r.created_at, updatedAt: r.updated_at,
      messageCount: r.message_count, preview: r.preview ? r.preview.slice(0, 100) : null,
    }));
  },

  /** True when the conversation exists AND belongs to this user. */
  ownedBy(id, userId) {
    if (!userId) return false;
    const row = getDb().prepare('SELECT 1 FROM conversations WHERE id = ? AND user_id = ?').get(id, userId);
    return Boolean(row);
  },

  /** Delete one conversation (messages cascade). Caller checks ownership first. */
  remove(id) {
    return getDb().prepare('DELETE FROM conversations WHERE id = ?').run(id).changes > 0;
  },

  /** Delete every conversation a user owns (MP06 §49 "clear history"). */
  clearForUser(userId) {
    return getDb().prepare('DELETE FROM conversations WHERE user_id = ?').run(userId).changes;
  },

  _clear() { getDb().prepare('DELETE FROM conversations').run(); },
};

function safeParse(json) {
  try { return JSON.parse(json); } catch { return {}; }
}
