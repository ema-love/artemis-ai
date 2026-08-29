/**
 * Rate limiting.
 *
 * Different endpoints carry different risk and cost, so they get different
 * limits rather than one global rule:
 *
 *   chat     strictest — every call costs a model request and real money
 *   auth     strict — brute-force resistance (used once Phase 03 lands)
 *   api      general read endpoints — generous
 *
 * The limits here are development defaults. Production tightens them and, once
 * there are accounts, keys by user rather than by IP — which is why each
 * limiter is named and exported separately instead of applied globally.
 *
 * A limiter is a policy the architecture supports, not a number carved in
 * stone; the numbers live here so they can move in one place.
 */

import rateLimit from 'express-rate-limit';
import { tooManyRequests } from '../lib/AppError.js';

/** Shared handler so a throttled response looks like every other error. */
const handler = (message) => (req, res, next) => next(
  tooManyRequests(message, { path: req.originalUrl }),
);

export const chatLimiter = rateLimit({
  windowMs: 60_000,          // 1 minute
  max: 15,                   // model calls are expensive; keep this low
  standardHeaders: true,     // RateLimit-* headers, so a client can back off
  legacyHeaders: false,
  handler: handler('You are sending messages faster than Artemis can think. Give it a moment.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,     // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler('Too many attempts. Wait a few minutes and try again.'),
});

export const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: handler('Too many requests. Slow down a moment.'),
});
