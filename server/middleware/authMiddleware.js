/**
 * Authentication middleware.
 *
 * `attachUser` runs everywhere and populates req.user from the session cookie
 * when one is valid — it never rejects, so public routes stay public and a
 * logged-in user is simply known to them.
 *
 * `requireAuth` is the guard for protected routes: no valid session → 401 in
 * the standard error shape. Authorisation lives on the server, never in the
 * browser, so a protected API endpoint is protected by this and not by the
 * frontend choosing whether to call it.
 */

import { authService } from '../services/authService.js';
import { SESSION_COOKIE } from './cookies.js';
import { unauthorized } from '../lib/AppError.js';

export function attachUser(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  req.user = token ? authService.resolveSession(token) : null;
  req.sessionToken = token ?? null;
  next();
}

export function requireAuth(req, _res, next) {
  if (!req.user) return next(unauthorized('You need to be signed in for that.'));
  next();
}
