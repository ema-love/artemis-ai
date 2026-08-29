/**
 * Application state.
 *
 * A small observable store, not a state-management library. Artemis needs
 * three things from state — a single source of truth, predictable updates,
 * and a way for the UI to react — and those fit in eighty lines.
 *
 * Rules:
 *   · State is replaced, never mutated in place. Subscribers receive a frozen
 *     snapshot, so a component cannot reach in and change shared state behind
 *     everyone's back.
 *   · Updates go through `update()`, which shallow-merges a patch. That keeps
 *     every change greppable.
 *   · Nothing here talks to the network. State stores results; api.js fetches
 *     them.
 */

import { clone } from './utils.js';

/** @typedef {'idle'|'sending'|'thinking'|'streaming'|'complete'|'error'} ChatStatus */

const initialState = {
  /** Signed-in user, or null. Populated by the auth layer. */
  user: null,

  /** Slug of the active agent. The server re-validates this on every call. */
  currentAgent: 'cyber-sentinel',

  /** Messages in the open conversation, oldest first. */
  conversation: [],

  /** Server-assigned id for the open conversation, or null before the first reply. */
  conversationId: null,

  /** @type {ChatStatus} — drives every visible state of the composer. */
  chatStatus: 'idle',

  /** Educational security score. Null until assessed; never invented. */
  securityHealth: null,

  /** Saved discoveries. */
  discoveries: [],

  /** Generic async flag for page-level work that is not the chat. */
  loading: false,

  /** User-facing error object: { code, message }. Never a raw exception. */
  error: null,
};

let state = Object.freeze(clone(initialState));
const subscribers = new Set();

/** Current snapshot. Frozen — treat it as read-only. */
export const getState = () => state;

/**
 * Shallow-merge a patch and notify subscribers.
 * Returns the new snapshot so callers can act on it without a second read.
 */
export function update(patch) {
  const previous = state;
  const next = Object.freeze({ ...previous, ...patch });
  if (next === previous) return previous;

  state = next;
  for (const subscriber of subscribers) {
    try {
      subscriber(next, previous);
    } catch (error) {
      // One broken subscriber must not stop the others from updating.
      console.error('[artemis] state subscriber failed', error);
    }
  }
  return next;
}

/** Subscribe to every change. Returns an unsubscribe function. */
export function subscribe(handler) {
  subscribers.add(handler);
  return () => subscribers.delete(handler);
}

/**
 * Subscribe to one key. The handler runs only when that key actually changes,
 * which is what most components want and saves them writing the comparison.
 */
export function select(key, handler) {
  return subscribe((next, previous) => {
    if (next[key] !== previous[key]) handler(next[key], previous[key]);
  });
}

/** Restore the initial state. Used by sign-out and by tests. */
export function reset() {
  update(clone(initialState));
}

/** Append a message immutably — the conversation array is never pushed to. */
export function appendMessage(message) {
  return update({ conversation: [...state.conversation, message] });
}

/** Replace one message by id, for streaming updates and retries. */
export function replaceMessage(messageId, patch) {
  return update({
    conversation: state.conversation.map((message) =>
      (message.id === messageId ? { ...message, ...patch } : message)),
  });
}
