/**
 * Cookie helpers.
 *
 * Express can *set* cookies (res.cookie) but does not *parse* them, and pulling
 * in cookie-parser for one header is not worth a dependency. This reads the
 * Cookie header into req.cookies, and centralises how the session cookie is
 * written and cleared so its security attributes are defined once.
 */

import { env } from '../config/env.js';

export const SESSION_COOKIE = 'artemis_session';

/** Parse the Cookie header into req.cookies. Values are URL-decoded. */
export function cookieParser(req, _res, next) {
  req.cookies = {};
  const header = req.headers.cookie;
  if (header) {
    for (const pair of header.split(';')) {
      const index = pair.indexOf('=');
      if (index < 0) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (name) req.cookies[name] = decodeURIComponent(value);
    }
  }
  next();
}

/**
 * The session cookie's security attributes, defined in one place:
 *   httpOnly  JavaScript cannot read it — an injected script cannot steal it
 *   secure    HTTPS only (relaxed in development, where there is no TLS)
 *   sameSite  'lax' — not sent on cross-site POSTs, which blocks CSRF on the
 *             state-changing endpoints while still surviving top-level
 *             navigation back into the app
 *   path '/'  valid for the whole site
 *   maxAge    matches the session TTL, so the browser drops it when it expires
 */
export function setSessionCookie(res, token, maxAgeMs) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });
}
