/**
 * Agent service — the boundary the HTTP layer calls.
 *
 * Phase 02 put the whole flow (validate agent, build context, call the model,
 * record turns) here. Phase 05 moves that flow into the orchestrator, which
 * adds the intelligence pipeline — intent routing, the safety gate, tools,
 * response review — around it.
 *
 * This module stays as the stable seam the controller depends on, so the HTTP
 * layer is unchanged: it still calls handleMessage and gets back the same
 * standardized response shape. Everything new is behind this call.
 */

import { orchestrator } from './orchestrator.js';

export const agentService = {
  /**
   * @param {object} input
   * @param {string} input.message
   * @param {string} input.agent            slug from the client, or 'auto'
   * @param {string|null} [input.conversationId]
   * @param {object|null} [input.user]
   * @param {AbortSignal} [input.signal]
   * @returns {Promise<{message, agent, conversationId, metadata}>}
   */
  handleMessage(input) {
    return orchestrator.handle(input);
  },
};
