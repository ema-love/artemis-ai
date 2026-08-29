/**
 * GET /api/health — liveness plus honest capability reporting.
 *
 * `intelligence: false` is the truth when no key is configured, and the
 * frontend uses it to disable the composer with an honest message rather than
 * letting a user send a message that can only fail. It never reports *why* the
 * key is missing, and never any part of the key.
 */

import { Router } from 'express';
import { geminiService } from '../services/geminiService.js';
import { BUILD_INFO } from '../config/build.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    intelligence: geminiService.isConfigured(),
    version: BUILD_INFO.version,
    phase: BUILD_INFO.phase,
  });
});
