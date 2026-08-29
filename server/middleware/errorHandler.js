/**
 * Centralised error handling and the 404.
 *
 * Every failure in the server funnels through here, so responses have one
 * predictable shape and so the rule about not leaking internals is enforced in
 * one place rather than trusted to every controller:
 *
 *   { "error": { "code": "...", "message": "...", "retryable": bool } }
 *
 * An AppError was thrown on purpose and its message was written for a person,
 * so it is passed through. Anything else escaped unexpectedly: it is logged in
 * full server-side, and the client gets a generic message and a 500 — never a
 * stack trace, a file path, or a database or model error string.
 */

import { AppError } from '../lib/AppError.js';
import { logger } from '../lib/logger.js';
import { env } from '../config/env.js';

/** 404 for anything that matched no route. Registered after all routes. */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'That endpoint does not exist.', retryable: false },
  });
}

// Express identifies an error handler by its four arguments; `next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // A cancelled request (client navigated away, timed out) is not an error.
  if (err?.name === 'AbortError') {
    if (!res.headersSent) res.status(499).end();
    return;
  }

  if (err instanceof AppError) {
    // Expected. Log the private detail; send only the public fields.
    if (err.status >= 500) {
      logger.error('Handled server error', { code: err.code, detail: err.detail, path: req.originalUrl });
    } else {
      logger.debug('Handled client error', { code: err.code, path: req.originalUrl });
    }
    res.status(err.status).json({
      error: { code: err.code, message: err.message, retryable: err.retryable },
    });
    return;
  }

  // Unexpected. This is the case that must never leak.
  logger.error('Unhandled error', {
    message: err?.message,
    stack: err?.stack,
    path: req.originalUrl,
  });
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our end. Try again in a moment.',
      // A stack is offered only in development, and only to the developer
      // running the server locally — never in production.
      ...(env.isDevelopment ? { devDetail: String(err?.message ?? err) } : {}),
      retryable: true,
    },
  });
}
