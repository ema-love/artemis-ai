/**
 * Tool registry.
 *
 * Every capability Artemis has is declared here, with an explicit contract:
 * name, description, the permissions it needs, a risk classification, and how
 * it runs. Nothing executes that is not in this registry — there is no path for
 * the model, or a user, to invoke an arbitrary capability. The default posture
 * is DENY: a tool reaches nothing it does not name.
 *
 * Two shapes of tool live here, because Artemis has two honestly-different
 * kinds of capability:
 *
 *   kind: 'prefetch'   deterministic, runs in the orchestrator BEFORE the model
 *                      and injects a labelled result into context (url_parse,
 *                      lagos_discovery). These have an execute().
 *   kind: 'grounding'  a generation-time model capability (web_search). It has
 *                      no execute(); the orchestrator enables it on the Gemini
 *                      call and reads sources back from the response.
 *
 * This split is what keeps tool use truthful: a prefetch tool's output is real
 * data we computed; a grounding tool's sources are real citations the model
 * returned. Neither is ever narrated as having happened unless it did.
 */

import { parseURL } from './tools/urlParse.js';
import { lookupDistricts } from './tools/lagosDiscovery.js';

/** Permission vocabulary. Default for any unlisted access is DENY. */
export const PERMISSION = {
  PUBLIC_INFORMATION: 'PUBLIC_INFORMATION',
  LOCATION: 'LOCATION',
  SECURITY_ANALYSIS: 'SECURITY_ANALYSIS',
  USER_DATA: 'USER_DATA',
  EXTERNAL_ACTION: 'EXTERNAL_ACTION',
};

const REGISTRY = new Map();

function register(tool) {
  REGISTRY.set(tool.name, tool);
}

register({
  name: 'url_parse',
  kind: 'prefetch',
  description: 'Break a URL into its real structure (scheme, registrable domain, '
    + 'subdomain, path). Structural only — performs no reputation or live scan.',
  permissions: [PERMISSION.SECURITY_ANALYSIS],
  risk: 'low',
  timeoutMs: 50,                       // pure computation
  execute: async ({ url }) => parseURL(url),
});

register({
  name: 'lagos_discovery',
  kind: 'prefetch',
  description: 'Look up curated (not live) reference data for Lagos districts '
    + 'the message names.',
  permissions: [PERMISSION.PUBLIC_INFORMATION],
  risk: 'low',
  timeoutMs: 50,
  execute: async ({ message }) => lookupDistricts(message),
});

register({
  name: 'web_search',
  kind: 'grounding',
  description: 'Live web search via Google Search grounding, for time-sensitive '
    + 'or current information. May be unavailable (quota/plan); when it is, '
    + 'Artemis answers from knowledge and says she could not fetch current data.',
  permissions: [PERMISSION.PUBLIC_INFORMATION],
  risk: 'low',
  // No execute(): grounding is enabled on the generation call, not pre-fetched.
});

export const toolService = {
  get(name) { return REGISTRY.get(name) ?? null; },
  list() { return [...REGISTRY.values()].map(({ execute, ...meta }) => meta); },
  has(name) { return REGISTRY.has(name); },

  /**
   * Run a prefetch tool with a timeout. Never throws to the caller: a tool
   * failure returns { ok: false } so the orchestrator can degrade rather than
   * fail the whole request. A grounding tool has no execute() and is rejected
   * here — it is enabled on the model call instead.
   */
  async run(name, input) {
    const tool = REGISTRY.get(name);
    if (!tool) return { ok: false, error: 'unknown tool' };
    if (tool.kind !== 'prefetch' || !tool.execute) {
      return { ok: false, error: 'not a prefetch tool' };
    }
    try {
      const result = await withTimeout(tool.execute(input), tool.timeoutMs ?? 1000, name);
      return { ok: true, tool: name, result };
    } catch (error) {
      return { ok: false, tool: name, error: String(error?.message ?? error) };
    }
  },
};

function withTimeout(promise, ms, name) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${name} timed out`)), ms)),
  ]);
}
