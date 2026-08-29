/**
 * Agent registry.
 *
 * One place that knows every agent exists, and the boundary between what the
 * browser may see and what it may not.
 *
 *   getPublicAgents()  → safe metadata for the /api/agents endpoint
 *   getAgent(slug)     → the full definition, including the private system
 *                        instruction, for server-side orchestration only
 *
 * The default agent is defined here too, so the frontend, the state store and
 * the orchestrator cannot disagree about what "the default" is.
 */

import { cyberSentinel } from './cyberSentinel.js';
import { digitalSafety } from './digitalSafety.js';
import { lagosFieldGuide } from './lagosFieldGuide.js';
import { composeSystemInstruction } from './persona.js';

const REGISTRY = new Map([
  [cyberSentinel.public.id, cyberSentinel],
  [digitalSafety.public.id, digitalSafety],
  [lagosFieldGuide.public.id, lagosFieldGuide],
]);

export const DEFAULT_AGENT = cyberSentinel.public.id;

/** Is this string a real agent slug? Used to validate untrusted input. */
export const isValidAgent = (slug) => REGISTRY.has(slug);

/** Public metadata for every agent, in display order. Safe to serialise. */
export function getPublicAgents() {
  return [...REGISTRY.values()].map((agent) => agent.public);
}

/**
 * Full definition for one agent, with its system instruction already composed
 * (shared persona + shared safety + domain). Server-side only — the returned
 * object contains the private instruction.
 *
 * @returns the agent, or null if the slug is unknown
 */
export function getAgent(slug) {
  const agent = REGISTRY.get(slug);
  if (!agent) return null;
  return {
    ...agent.public,
    systemInstruction: composeSystemInstruction(agent.systemInstruction),
  };
}
