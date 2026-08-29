/**
 * POST /api/chat — the one route that reaches the model.
 *
 * Order matters: rate-limit first (cheap rejection before any work), then
 * validate (reject malformed input before the controller), then handle.
 *
 * Streaming (SSE) will be added here in Phase 05. The service already supports
 * it and the client already models a streaming state; only this route and the
 * controller change when it lands. Nothing downstream needs to.
 */

import { Router } from 'express';
import { chatLimiter } from '../middleware/rateLimiter.js';
import { validateChatRequest } from '../middleware/validate.js';
import { postChat } from '../controllers/chatController.js';

export const chatRouter = Router();

chatRouter.post('/', chatLimiter, validateChatRequest, postChat);
