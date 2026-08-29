/**
 * Auth controller.
 *
 * HTTP glue only. It reads the validated credentials, asks the auth service to
 * do the work, sets or clears the session cookie, and returns the public user.
 * It never sees how passwords are hashed or how sessions are stored — that is
 * the service's job, and keeping this thin is what lets the storage change
 * underneath without touching the HTTP layer.
 */

import { authService } from '../services/authService.js';
import { sessionStore } from '../services/sessionStore.js';
import { setSessionCookie, clearSessionCookie } from '../middleware/cookies.js';

export async function postSignup(req, res, next) {
  try {
    const { user, sessionToken } = await authService.signup(req.credentials);
    setSessionCookie(res, sessionToken, sessionStore.ttlMs);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function postLogin(req, res, next) {
  try {
    const { user, sessionToken } = await authService.login(req.credentials);
    setSessionCookie(res, sessionToken, sessionStore.ttlMs);
    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export function postLogout(req, res) {
  // Revoke server-side (so the token is dead even if the cookie lingers) and
  // clear the cookie. Always succeeds — signing out is not something that can
  // fail from the user's side.
  authService.logout(req.sessionToken);
  clearSessionCookie(res);
  res.json({ ok: true });
}

export function getMe(req, res) {
  // attachUser has already resolved the session. Null is a normal answer, not
  // an error: it simply means nobody is signed in.
  res.json({ user: req.user });
}
