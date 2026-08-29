/**
 * Agent orchestrator.
 *
 * The brain-stem between the HTTP layer and the model. Given only what the
 * frontend is trusted to send — an agent slug, a message, and maybe a
 * conversation id — it decides everything about how Artemis actually behaves:
 *
 *   1. validate and resolve the agent (never trust the slug)
 *   2. load that agent's server-side system instruction
 *   3. find or create the conversation
 *   4. record the user's turn
 *   5. assemble bounded context
 *   6. call the model through the Gemini service
 *   7. record Artemis's turn
 *   8. return a standardized Artemis response
 *
 * The frontend does not decide behaviour; it makes a request. This is where
 * agent safety is actually enforced — never in the browser.
 */

import { getAgent, isValidAgent, DEFAULT_AGENT } from '../agents/index.js';
import { geminiService } from './geminiService.js';
import { conversationStore } from './conversationStore.js';
import { AI_CONFIG } from '../config/ai.js';
import { badRequest } from '../lib/AppError.js';
import { logger } from '../lib/logger.js';

export const agentService = {
  /**
   * @param {object} input
   * @param {string} input.message
   * @param {string} input.agent            slug from the client (untrusted)
   * @param {string|null} [input.conversationId]
   * @param {object|null} [input.user]
   * @param {AbortSignal} [input.signal]
   * @returns {Promise<{message, agent, conversationId, metadata}>}
   */
  async handleMessage({ message, agent: requestedAgent, conversationId = null, user = null, signal }) {
    // The slug is client input. An unknown one is rejected, not silently
    // coerced — a request for an agent that does not exist is a bug worth
    // surfacing, not a default worth guessing.
    if (!isValidAgent(requestedAgent)) {
      throw badRequest(`Unknown agent "${requestedAgent}".`, { requestedAgent });
    }
    const agent = getAgent(requestedAgent);

    // Resolve the conversation. A supplied id that we do not recognise (an old
    // client, a restart wiped the in-memory store) starts a fresh one rather
    // than erroring — losing history is recoverable; a hard failure is not.
    let conversation = conversationId ? conversationStore.get(conversationId) : null;
    if (conversation && conversation.agent !== agent.id) {
      // The user switched agents mid-conversation. That is allowed, and the
      // new turn is answered by the new agent; the shared history stays.
      conversation.agent = agent.id;
    }
    if (!conversation) {
      conversation = conversationStore.create({ userId: user?.id ?? null, agent: agent.id });
    }

    // Record the user's turn BEFORE building history, so context is complete,
    // and as role 'user' only — a client can never inject a system turn.
    conversationStore.addMessage(conversation.id, { role: 'user', content: message });

    // History excludes the turn we just added (it is the live `message`), and
    // is bounded by count and characters — the context strategy, applied here.
    const history = conversationStore
      .getHistoryForModel(conversation.id, {
        maxMessages: AI_CONFIG.context.maxHistoryMessages,
        maxChars: AI_CONFIG.context.maxHistoryChars,
      })
      .slice(0, -1);

    logger.debug('Dispatching to model', {
      agent: agent.id,
      conversationId: conversation.id,
      historyTurns: history.length,
    });

    const result = await geminiService.generateResponse({
      systemInstruction: agent.systemInstruction,
      history,
      message,
      signal,
    });

    conversationStore.addMessage(conversation.id, {
      role: 'assistant',
      content: result.text,
      metadata: { model: result.model, finishReason: result.finishReason },
    });

    // The standardized Artemis response. `metadata` is shaped for what later
    // phases will fill (sources, confidence) without exposing model internals.
    return {
      message: result.text,
      agent: agent.id,
      conversationId: conversation.id,
      metadata: {
        type: 'educational',
        sources: [],
        confidence: null,
      },
    };
  },
};
