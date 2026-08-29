/**
 * Authentication — interface, plus a development stand-in.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  DEVELOPMENT IMPLEMENTATION — NOT PRODUCTION AUTHENTICATION.             │
 * │                                                                          │
 * │  Nothing below verifies anybody. There is no password check, no token,   │
 * │  no server round trip and no session. It exists so the dashboard can be  │
 * │  built against a stable interface before Phase 03 supplies a real one.   │
 * │                                                                          │
 * │  It refuses to run outside development (see `assertDevelopment`), so it  │
 * │  cannot be shipped by accident.                                          │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * Why an interface at all: the dashboard, the navbar and the router all need
 * to ask "who is this, and are they signed in?". If they each ask Supabase —
 * or Firebase, or our own backend — directly, then swapping providers means
 * touching every one of them. They ask `auth` instead, and Phase 03 replaces
 * exactly one file.
 *
 * On session storage: the real implementation must NOT keep tokens in
 * localStorage, which is readable by any script that gets injected into the
 * page. It should use an HTTP-only, Secure, SameSite cookie set by the server,
 * which the browser attaches automatically and JavaScript cannot read. That is
 * why `api.js` already sends `credentials: 'same-origin'` and why nothing in
 * this interface returns a token: no caller should ever hold one.
 */

import { update, getState } from './state.js';
import { api, ApiError } from './api.js';

const DEV_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '']);

function isDevelopment() {
  return typeof location === 'undefined' || DEV_HOSTS.has(location.hostname);
}

function assertDevelopment(action) {
  if (isDevelopment()) return;
  throw new ApiError({
    code: 'AUTH_NOT_IMPLEMENTED',
    message: 'Sign-in is not available yet. Authentication ships in Phase 02.',
  });
}

/**
 * The interface every consumer codes against. Phase 03 swaps the body of each
 * method for a real call; no signature changes.
 */
export const auth = {
  /** @returns {Promise<{id: string, name: string, email: string}|null>} */
  async getCurrentUser() {
    return getState().user;
  },

  isAuthenticated() {
    return getState().user !== null;
  },

  /**
   * DEMO: accepts any well-formed input and fabricates a local user object.
   * Real implementation: POST /api/auth/login, server sets an HTTP-only
   * cookie, and the response body carries the user profile — never a token.
   */
  async login({ email }) {
    assertDevelopment('login');
    const user = demoUser(email);
    update({ user, error: null });
    return user;
  },

  /** DEMO: same caveat as `login`. */
  async signup({ email, name }) {
    assertDevelopment('signup');
    const user = { ...demoUser(email), name: name || demoUser(email).name };
    update({ user, error: null });
    return user;
  },

  /**
   * Clearing local state is correct in both worlds; the real implementation
   * additionally calls the server so the session cookie is revoked rather
   * than merely forgotten.
   */
  async logout() {
    update({ user: null, conversation: [], conversationId: null });
  },

  /** True when the caller is talking to the stand-in rather than a real server. */
  isDemo() {
    return true;
  },
};

function demoUser(email) {
  const handle = String(email || 'explorer@example.com').split('@')[0];
  return {
    id: 'demo-user',
    name: handle.charAt(0).toUpperCase() + handle.slice(1),
    email,
    demo: true,          // consumers can badge the UI honestly
  };
}

/* Referenced so the intended real call path is visible from this file even
   while unimplemented. See api.login / api.signup. */
void api;
