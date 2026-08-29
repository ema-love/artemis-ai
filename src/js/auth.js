/**
 * Authentication — the real implementation.
 *
 * Phase 02 shipped this file as a development stand-in behind a stable
 * interface, on the promise that Phase 03 would replace exactly this one file
 * and nothing that consumes it. This is that replacement. The signatures are
 * unchanged; the bodies now call the backend.
 *
 * The session is an HTTP-only cookie set by the server. This module never sees
 * a token, never stores one, and never touches localStorage — a script that
 * gets injected into the page has nothing here to steal. `api.js` already
 * sends credentials with every request, so the cookie rides along
 * automatically and authentication "just works" without the frontend handling
 * a secret at all.
 *
 * State is the single source of truth for "who is signed in". These methods
 * update it; components subscribe to it (state.select('user', …)) rather than
 * calling auth on every render.
 */

import { update, getState } from './state.js';
import { api } from './api.js';

export const auth = {
  /**
   * Hydrate the signed-in user from the session cookie, once, at app start.
   * A logged-out visitor is the normal case, not an error, so a failed /me
   * simply resolves to "nobody signed in".
   */
  async init() {
    try {
      const { user } = await api.me();
      update({ user: user ?? null });
      return user ?? null;
    } catch {
      update({ user: null });
      return null;
    }
  },

  /** The current user without a round trip. Null when signed out. */
  getCurrentUser() {
    return getState().user;
  },

  isAuthenticated() {
    return getState().user !== null;
  },

  /**
   * Create an account. On success the server has set the session cookie and
   * returned the public user, which becomes the source of truth.
   * Throws ApiError on failure — the form renders `error.message`.
   */
  async signup({ name, email, password }) {
    const { user } = await api.signup({ name, email, password });
    update({ user, error: null });
    return user;
  },

  async login({ email, password }) {
    const { user } = await api.login({ email, password });
    update({ user, error: null });
    return user;
  },

  /**
   * Sign out. The server revokes the session and clears the cookie; we clear
   * the local user and any conversation that belonged to them. Even if the
   * request fails (offline), the local state is cleared so the UI reflects a
   * signed-out session immediately.
   */
  async logout() {
    try {
      await api.logout();
    } finally {
      update({ user: null, conversation: [], conversationId: null });
    }
  },
};
