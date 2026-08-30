/**
 * Dashboard controllers — the authenticated per-user surface.
 *
 * Every handler here derives identity from req.user (set by the session
 * middleware), NEVER from anything the client sent. That is the whole security
 * model of MP06 §62–63: a user can only ever read or change their own data,
 * and the server does not accept a client-supplied userId to widen that. The
 * requireAuth guard on the routes guarantees req.user exists.
 */

import { conversationStore } from '../services/conversationStore.js';
import { savedStore } from '../services/savedStore.js';
import { userStore, toPublicUser } from '../services/userStore.js';
import { sessionStore } from '../services/sessionStore.js';
import { clearSessionCookie } from '../middleware/cookies.js';
import { assess, questionnaire } from '../services/securityHealthService.js';
import { notFound, badRequest } from '../lib/AppError.js';

/* -- Conversations ------------------------------------------------------- */

export function listConversations(req, res) {
  res.json({ conversations: conversationStore.listForUser(req.user.id) });
}

export function getConversation(req, res, next) {
  // Ownership is checked before anything is returned — a valid id belonging to
  // someone else is a 404, not a 403, so existence itself is not leaked.
  if (!conversationStore.ownedBy(req.params.id, req.user.id)) {
    return next(notFound('That conversation does not exist.'));
  }
  res.json({ conversation: conversationStore.get(req.params.id) });
}

export function deleteConversation(req, res, next) {
  if (!conversationStore.ownedBy(req.params.id, req.user.id)) {
    return next(notFound('That conversation does not exist.'));
  }
  conversationStore.remove(req.params.id);
  res.json({ ok: true });
}

/* -- Saved --------------------------------------------------------------- */

export function listSaved(req, res) {
  res.json({ saved: savedStore.list(req.user.id) });
}

export function addSaved(req, res, next) {
  const { type, ref, title, summary, meta } = req.body ?? {};
  if (typeof type !== 'string' || typeof ref !== 'string' || typeof title !== 'string') {
    return next(badRequest('A saved item needs a type, ref and title.'));
  }
  const item = savedStore.add(req.user.id, { type, ref, title, summary: summary ?? null, meta: meta ?? {} });
  res.status(201).json({ item });
}

export function removeSaved(req, res) {
  const removed = savedStore.remove(req.user.id, req.params.id);
  res.json({ ok: removed });
}

/* -- Profile ------------------------------------------------------------- */

export function getProfile(req, res) {
  const user = userStore.findById(req.user.id);
  res.json({
    profile: {
      ...toPublicUser(user),
      counts: {
        conversations: conversationStore.listForUser(req.user.id).length,
        saved: savedStore.count(req.user.id),
      },
    },
  });
}

export function patchProfile(req, res, next) {
  const { name } = req.body ?? {};
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return next(badRequest('Name cannot be empty.'));
  }
  const user = userStore.updateProfile(req.user.id, { name });
  res.json({ profile: toPublicUser(user) });
}

/* -- Settings / preferences (onboarding lives here too) ------------------ */

export function getSettings(req, res) {
  const user = userStore.findById(req.user.id);
  res.json({ settings: user.preferences });
}

export function patchSettings(req, res, next) {
  const patch = req.body ?? {};
  // Validate the shapes we accept; ignore anything else.
  const clean = {};
  if ('onboarded' in patch) clean.onboarded = Boolean(patch.onboarded);
  if ('reducedMotion' in patch) clean.reducedMotion = Boolean(patch.reducedMotion);
  if ('responseStyle' in patch) {
    const allowed = ['quick', 'proper', 'examples', 'explore', null];
    if (!allowed.includes(patch.responseStyle)) return next(badRequest('Unknown response style.'));
    clean.responseStyle = patch.responseStyle;
  }
  if ('interests' in patch) {
    if (!Array.isArray(patch.interests)) return next(badRequest('Interests must be a list.'));
    clean.interests = patch.interests.filter((i) => typeof i === 'string').slice(0, 12);
  }
  const prefs = userStore.setPreferences(req.user.id, clean);
  res.json({ settings: prefs });
}

/* -- Security health (educational self-check) ---------------------------- */

export function getSecurityQuestions(_req, res) {
  res.json({ questionnaire: questionnaire() });
}

export function postSecurityCheck(req, res, next) {
  const answers = req.body?.answers;
  if (answers && typeof answers !== 'object') return next(badRequest('Answers must be an object.'));
  res.json({ result: assess(answers ?? {}) });
}

/* -- Destructive account actions (now that data is durable, MP06 §49, §68) -- */

/** Delete every conversation the user owns. Confirmed on the client first. */
export function clearConversations(req, res) {
  const removed = conversationStore.clearForUser(req.user.id);
  res.json({ ok: true, removed });
}

/**
 * Delete the account and everything it owns. The schema cascades sessions,
 * conversations, messages and saved items; we also revoke sessions explicitly
 * and clear the cookie so the current browser is signed out immediately.
 */
export function deleteAccount(req, res) {
  const userId = req.user.id;
  sessionStore.destroyAllForUser(userId);
  userStore.delete(userId);
  clearSessionCookie(res);
  res.json({ ok: true });
}
