/**
 * Authentication orchestration.
 *
 * The one place that knows how signup, login and logout actually work. It ties
 * together the user store, the password hasher and the session store, and it
 * is the only module allowed to see a plaintext password — which it hashes or
 * verifies immediately and never stores or logs.
 *
 * Everything here is real. The stores underneath it are in-memory for now
 * (labelled as such), but the security — salted scrypt hashing, opaque
 * server-side sessions, constant-time verification, uniform failure — is the
 * production design, not a stand-in.
 */

import { userStore, toPublicUser } from './userStore.js';
import { sessionStore } from './sessionStore.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { badRequest, unauthorized, AppError } from '../lib/AppError.js';
import { validateSignup, validateLogin } from '../../src/js/validators.js';

export const authService = {
  /**
   * Register a new user and open a session.
   * @returns {Promise<{user, sessionToken}>}
   */
  async signup({ name, email, password }) {
    // Re-validate on the server. The browser validated too, but the server
    // never trusts that — this is the authoritative check.
    const errors = validateSignup({ name, email, password });
    if (Object.keys(errors).length > 0) {
      throw new AppError('INVALID_CREDENTIALS', firstMessage(errors), { status: 400, detail: errors });
    }

    if (userStore.findByEmail(email)) {
      // A real product must weigh this against enumeration: telling a stranger
      // which emails are registered is a small leak. At signup, a clear
      // "already registered" is the better UX and the standard trade-off; the
      // login path below is where enumeration actually matters, and there it
      // is closed.
      throw badRequest('An account with that email already exists. Try signing in.');
    }

    const passwordHash = await hashPassword(password);
    const user = userStore.create({ name, email, passwordHash });
    const sessionToken = sessionStore.create(user.id);
    return { user: toPublicUser(user), sessionToken };
  },

  /**
   * Verify credentials and open a session.
   *
   * Failure is uniform: a wrong email and a wrong password produce the exact
   * same error, and a wrong email still runs a password verification against a
   * dummy hash so the response takes the same time either way. Together these
   * stop an attacker from using the login form to discover which emails have
   * accounts.
   */
  async login({ email, password }) {
    const errors = validateLogin({ email, password });
    if (Object.keys(errors).length > 0) {
      throw new AppError('INVALID_CREDENTIALS', firstMessage(errors), { status: 400, detail: errors });
    }

    const user = userStore.findByEmail(email);
    const hashToCheck = user ? user.passwordHash : DUMMY_HASH;
    const ok = await verifyPassword(password, hashToCheck);

    if (!user || !ok) {
      throw unauthorized('That email and password do not match.');
    }

    const sessionToken = sessionStore.create(user.id);
    return { user: toPublicUser(user), sessionToken };
  },

  /** Revoke a session. Safe to call with an unknown or absent token. */
  logout(sessionToken) {
    sessionStore.destroy(sessionToken);
  },

  /** Resolve a session token to a public user, or null. Used by the middleware. */
  resolveSession(sessionToken) {
    const userId = sessionStore.resolve(sessionToken);
    if (!userId) return null;
    return toPublicUser(userStore.findById(userId));
  },
};

const firstMessage = (errors) => Object.values(errors)[0] ?? 'Check your details and try again.';

/**
 * A real scrypt hash of a random value, computed once at module load. Verifying
 * against it when the email is unknown makes the "no such user" path cost the
 * same as the "wrong password" path — the timing-equalisation half of
 * anti-enumeration. It never matches any real password.
 */
const DUMMY_HASH = await hashPassword(randomHex());

function randomHex() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
}
