/**
 * web_search — live web search via Gemini's Google Search grounding.
 *
 * This is the one tool that reaches the outside world, and it is where the
 * Golden Rule bites hardest: Artemis must NEVER claim to have searched when she
 * did not. So this module reports, truthfully, one of three outcomes:
 *
 *   { available: false, ... }   grounding is not usable (no key, quota, error)
 *   { available: true, grounded: true,  sources }   a real search happened
 *   { available: true, grounded: false }            search ran but found nothing
 *
 * Grounding is not a classic pre-fetch tool with an execute() that returns
 * text; it is a generation-time capability. So the real work happens inside the
 * Gemini call (geminiService enables the googleSearch tool when the
 * orchestrator asks for fresh data). This module owns the availability probe
 * and the source extraction, keeping that knowledge in one place.
 *
 * On this project's current key, grounding returns 429 (the free tier grants no
 * search quota), so `available` resolves false and Artemis answers from her own
 * knowledge while saying plainly she could not fetch current information. That
 * is the intended, honest degraded path — not a bug.
 */

import { logger } from '../../lib/logger.js';

/**
 * Extract normalised sources from a grounded response's metadata.
 * @returns {Array<{title, url, publisher}>}
 */
export function extractSources(response) {
  const gm = response?.candidates?.[0]?.groundingMetadata;
  const chunks = gm?.groundingChunks ?? [];
  const sources = chunks
    .map((chunk) => chunk.web)
    .filter(Boolean)
    .map((web) => ({
      title: web.title ?? null,
      url: web.uri ?? null,
      publisher: hostOf(web.uri),
    }));
  // De-duplicate by url.
  const seen = new Set();
  return sources.filter((s) => s.url && !seen.has(s.url) && seen.add(s.url));
}

export function searchQueries(response) {
  return response?.candidates?.[0]?.groundingMetadata?.webSearchQueries ?? [];
}

/**
 * Classify a grounding failure. A quota/availability failure means "search is
 * off right now" (degrade honestly); anything else is logged and also degrades.
 */
export function isGroundingUnavailable(error) {
  const status = error?.status ?? error?.code;
  const message = String(error?.message ?? '').toLowerCase();
  const unavailable = status === 429 || status === 403
    || /quota|resource_exhausted|permission|not.*(enabled|available)/.test(message);
  if (unavailable) logger.debug('Web search unavailable, degrading to model knowledge', { status });
  return unavailable;
}

function hostOf(uri) {
  try { return new URL(uri).hostname.replace(/^www\./, ''); } catch { return null; }
}
