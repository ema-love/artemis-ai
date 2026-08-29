/**
 * User store.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │  DEMO IMPLEMENTATION — in-memory. Users do NOT survive a restart.         │
 * │                                                                          │
 * │  What is stored is real: a hashed password (scrypt, salted) and never a   │
 * │  plaintext one. The MOCK is the persistence, not the security. Phase 08   │
 * │  swaps the body of these methods for a database; the auth service that    │
 * │  calls them does not change.                                              │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * Email is the identity, matched case-insensitively (people capitalise
 * inconsistently), but stored in the form the user typed for display.
 */

import { randomUUID } from 'node:crypto';

const usersById = new Map();
const idByEmail = new Map();   // lowercased email -> id

const key = (email) => String(email).trim().toLowerCase();

export const userStore = {
  findByEmail(email) {
    const id = idByEmail.get(key(email));
    return id ? usersById.get(id) : null;
  },

  findById(id) {
    return usersById.get(id) ?? null;
  },

  /**
   * Create a user. The caller passes an ALREADY-HASHED password — this store
   * never sees a plaintext one, which keeps hashing in exactly one place
   * (authService) and makes it impossible to store a plaintext by mistake.
   */
  create({ name, email, passwordHash }) {
    if (idByEmail.has(key(email))) {
      throw new Error('A user with that email already exists.');
    }
    const now = new Date().toISOString();
    const user = {
      id: randomUUID(),
      name: name.trim(),
      email: email.trim(),
      passwordHash,
      createdAt: now,
      // Onboarding + settings live on the user record. Non-sensitive
      // preferences only; never anything secret.
      preferences: {
        onboarded: false,
        interests: [],          // from onboarding step 1
        responseStyle: null,    // 'quick' | 'proper' | 'examples' | 'explore'
        reducedMotion: false,
      },
    };
    usersById.set(user.id, user);
    idByEmail.set(key(email), user.id);
    return user;
  },

  /** Update mutable profile fields (name only for now). Email is identity. */
  updateProfile(id, { name }) {
    const user = usersById.get(id);
    if (!user) return null;
    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    return user;
  },

  /** Merge preference patch. Only known keys are accepted. */
  setPreferences(id, patch) {
    const user = usersById.get(id);
    if (!user) return null;
    const allowed = ['onboarded', 'interests', 'responseStyle', 'reducedMotion'];
    for (const key of allowed) {
      if (key in patch) user.preferences[key] = patch[key];
    }
    return user.preferences;
  },

  /** Test/dev helper. */
  _clear() { usersById.clear(); idByEmail.clear(); },
};

/**
 * Strip a user record to what is safe to send to the browser. The password
 * hash MUST never leave the server, so every path that returns a user goes
 * through this — there is no way to serialise a raw record by accident.
 */
export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id, name: user.name, email: user.email, createdAt: user.createdAt,
    preferences: user.preferences ?? { onboarded: false, interests: [], responseStyle: null, reducedMotion: false },
  };
}
