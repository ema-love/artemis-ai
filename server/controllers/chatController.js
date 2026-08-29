/**
 * Chat controller.
 *
 * Thin by design. It owns the HTTP concern — read the validated request, tie
 * an abort signal to the client connection, hand off to the orchestrator, shape
 * the response — and nothing about how Artemis thinks. All of that is in
 * agentService, which this controller does not look inside.
 */

import { agentService } from '../services/agentService.js';

export async function postChat(req, res, next) {
  // req.chat was produced by validateChatRequest; req.body is not touched here.
  const { message, agent, conversationId } = req.chat;

  // If the client disconnects, abort the model call instead of paying for a
  // completion nobody will read.
  const controller = new AbortController();
  req.on('close', () => controller.abort('client closed connection'));

  try {
    const result = await agentService.handleMessage({
      message,
      agent,
      conversationId,
      user: req.user ?? null,      // populated once real auth exists
      signal: controller.signal,
    });
    res.json(result);
  } catch (error) {
    next(error);                    // the error handler owns the response shape
  }
}
