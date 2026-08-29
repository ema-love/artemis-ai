/**
 * Credential validation rules — shared by the browser and the server.
 *
 * This module has no imports and no side effects, so the exact same code runs
 * in both places. That matters for one reason: the client validates so a
 * person gets instant, specific feedback, and the server validates because it
 * can NEVER trust the client. Sharing the rules means the two cannot silently
 * disagree about what "valid" means.
 *
 * The server importing browser-side code is fine here precisely because there
 * is nothing browser-specific in it — no DOM, no fetch, no globals.
 */

export const RULES = {
  password: { min: 8, max: 200 },
  name: { min: 1, max: 80 },
  email: { max: 254 },   // the practical RFC 5321 ceiling
};

/**
 * Pragmatic email check. Full RFC 5322 validation is famously not worth doing
 * with a regex, and rejecting valid-but-unusual addresses annoys real people;
 * the authoritative test is always "can we deliver to it?". This catches the
 * obvious mistakes and nothing more.
 */
export function validateEmail(value) {
  const email = String(value ?? '').trim();
  if (!email) return 'Enter your email address.';
  if (email.length > RULES.email.max) return 'That email address is too long.';
  // one @, something before, a dotted domain after, no spaces
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That does not look like an email address.';
  return null;
}

export function validatePassword(value) {
  const password = String(value ?? '');
  if (!password) return 'Enter a password.';
  if (password.length < RULES.password.min) {
    return `Use at least ${RULES.password.min} characters.`;
  }
  if (password.length > RULES.password.max) return 'That password is too long.';
  return null;
}

/**
 * Sign-in only checks that a password is present — never the strength of an
 * existing one. Telling someone their existing password is "too short" at the
 * login screen leaks that it does not meet current rules and helps nobody.
 */
export function validatePasswordPresent(value) {
  return String(value ?? '') ? null : 'Enter your password.';
}

export function validateName(value) {
  const name = String(value ?? '').trim();
  if (!name) return 'Enter your name.';
  if (name.length > RULES.name.max) return 'That name is too long.';
  return null;
}

/** Validate a whole sign-up payload; returns a field→message map (empty = ok). */
export function validateSignup({ name, email, password }) {
  return compact({
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
  });
}

/** Validate a whole sign-in payload. */
export function validateLogin({ email, password }) {
  return compact({
    email: validateEmail(email),
    password: validatePasswordPresent(password),
  });
}

const compact = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message != null));
