/**
 * Input validation for the chat endpoint.
 *
 * Every field a client sends is treated as hostile until proven otherwise.
 * Validation happens here, at the edge, so a controller can assume it is
 * working with a clean, bounded message — and so a bad request is answered
 * with a clear 400 rather than blowing up deeper in the stack.
 *
 * This is not sanitisation for display. The message is passed to the model as
 * data (never interpolated into an instruction), and any model output is
 * escaped at render time in the browser. What this guards is shape and size:
 * a present, non-empty, reasonably-bounded string, and a well-formed agent
 * slug and conversation id.
 */

import { badRequest } from '../lib/AppError.js';
import { AI_CONFIG } from '../config/ai.js';
import { isValidAgent } from '../agents/index.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateChatRequest(req, _res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    return next(badRequest('The request body must be a JSON object.'));
  }

  const { message, agent, conversationId } = body;

  if (typeof message !== 'string') {
    return next(badRequest('A "message" string is required.'));
  }
  const trimmed = message.trim();
  if (trimmed.length < AI_CONFIG.limits.minMessageChars) {
    return next(badRequest('The message is empty.'));
  }
  if (trimmed.length > AI_CONFIG.limits.maxMessageChars) {
    // A hard cap protects both cost and the context window. The number is in
    // config so it is tunable without touching this file.
    return next(badRequest(
      `That message is too long. Keep it under ${AI_CONFIG.limits.maxMessageChars} characters.`,
    ));
  }

  // 'auto' lets Artemis route the message herself; any other value must be a
  // real agent slug. An unknown slug is rejected, never silently defaulted.
  if (typeof agent !== 'string' || (agent !== 'auto' && !isValidAgent(agent))) {
    return next(badRequest('A valid "agent" is required (or "auto").'));
  }

  if (conversationId !== undefined && conversationId !== null) {
    if (typeof conversationId !== 'string' || !UUID_RE.test(conversationId)) {
      return next(badRequest('"conversationId" must be a valid id.'));
    }
  }

  // Hand the controller a normalised, trusted payload. It never re-reads
  // req.body, so there is one place where "the validated request" is defined.
  req.chat = {
    message: trimmed,
    agent,
    conversationId: conversationId ?? null,
  };
  next();
}

/**
 * Validate a sign-up request body: name, email, password.
 * Shape-and-size only; the auth service re-runs the same shared rules as the
 * authoritative check, so this is the fast, friendly first gate.
 */
export function validateSignupRequest(req, _res, next) {
  const { name, email, password } = req.body ?? {};
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    return next(badRequest('Name, email and password are required.'));
  }
  req.credentials = { name, email, password };
  next();
}

/** Validate a sign-in request body: email, password. */
export function validateLoginRequest(req, _res, next) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return next(badRequest('Email and password are required.'));
  }
  req.credentials = { email, password };
  next();
}
