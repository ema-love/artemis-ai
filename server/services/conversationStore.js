/**
 * Conversation persistence.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  DEMO IMPLEMENTATION — in-memory. Conversations do NOT survive a          │
 * │  restart, and are shared by no one because there is only one process.     │
 * │  Phase 08 replaces the body of these methods with a database. The         │
 * │  interface is what the rest of the server depends on, so that swap        │
 * │  touches only this file.                                                   │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * The model matches the documented conversation shape:
 *   conversation { id, userId, agent, title, createdAt, updatedAt, messages[] }
 *   message      { id, role, content, timestamp, metadata }
 *
 * A cap on total conversations keeps this from being a trivial way to exhaust
 * memory while it is process-local; it is a stand-in bound, not a real quota.
 */

import { randomUUID } from 'node:crypto';

const conversations = new Map();
const MAX_CONVERSATIONS = 5000;   // demo guard against unbounded growth

export const conversationStore = {
  /** Create a conversation and return it. */
  create({ userId = null, agent }) {
    if (conversations.size >= MAX_CONVERSATIONS) {
      // Evict the oldest. Acceptable for a demo store; a database would not do this.
      const oldest = conversations.keys().next().value;
      conversations.delete(oldest);
    }
    const now = new Date().toISOString();
    const conversation = {
      id: randomUUID(),
      userId,
      agent,
      title: null,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    conversations.set(conversation.id, conversation);
    return conversation;
  },

  get(id) {
    return conversations.get(id) ?? null;
  },

  /**
   * Append a message. `role` is constrained to user|assistant — a client can
   * never write a `system` turn, which is what keeps prompt injection from
   * entering through the conversation model.
   */
  addMessage(id, { role, content, metadata = {} }) {
    const conversation = conversations.get(id);
    if (!conversation) return null;
    if (role !== 'user' && role !== 'assistant') {
      throw new Error(`Refusing to store message with role "${role}".`);
    }
    const message = {
      id: randomUUID(),
      role,
      content,
      timestamp: new Date().toISOString(),
      metadata,
    };
    conversation.messages.push(message);
    conversation.updatedAt = message.timestamp;

    // Title the conversation from its first user message, trimmed.
    if (!conversation.title && role === 'user') {
      conversation.title = content.slice(0, 60) + (content.length > 60 ? '…' : '');
    }
    return message;
  },

  /**
   * Recent turns formatted for the model, oldest first, bounded by both a
   * message count and a character budget. This is the context strategy in one
   * place: never send the whole history — it costs linearly and buries the
   * current question. Older turns will be summarised rather than dropped once
   * summarisation exists (Phase 05).
   */
  getHistoryForModel(id, { maxMessages, maxChars }) {
    const conversation = conversations.get(id);
    if (!conversation) return [];

    const turns = [];
    let chars = 0;
    // Walk backward from the most recent, stopping at either budget.
    for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
      const message = conversation.messages[i];
      if (turns.length >= maxMessages) break;
      if (chars + message.content.length > maxChars) break;
      turns.push({
        role: message.role === 'assistant' ? 'model' : 'user',
        text: message.content,
      });
      chars += message.content.length;
    }
    return turns.reverse();
  },

  /** Test/dev helper. */
  _clear() { conversations.clear(); },
};
