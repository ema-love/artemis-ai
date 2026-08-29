/**
 * GET /api/agents — public agent metadata.
 *
 * The safe half of the agent system: id, name, theme, icon, suggested prompts.
 * The system instructions that actually shape each agent are assembled in
 * agentService and never appear here, so this response can be cached and sent
 * to any browser.
 */

import { Router } from 'express';
import { getPublicAgents, DEFAULT_AGENT } from '../agents/index.js';

export const agentsRouter = Router();

agentsRouter.get('/', (_req, res) => {
  res.json({ agents: getPublicAgents(), defaultAgent: DEFAULT_AGENT });
});
