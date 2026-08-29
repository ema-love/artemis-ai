/**
 * Environment, read and validated once at boot.
 *
 * Two rules:
 *   · No other module reads `process.env`. They import from here, so what the
 *     application depends on is one readable list rather than a grep.
 *   · A missing key fails loudly in development and never leaks. `hasGeminiKey`
 *     is exported; the key itself is exported only to the Gemini service, and
 *     is never logged, never serialised and never sent in a response.
 */

import { logger } from '../lib/logger.js';

const NODE_ENV = process.env.NODE_ENV ?? 'development';
const isProduction = NODE_ENV === 'production';

/** The key is read once here and referenced nowhere else outside geminiService. */
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || null;

export const env = {
  NODE_ENV,
  isProduction,
  isDevelopment: !isProduction,
  PORT: Number(process.env.PORT ?? 3000),
  HOST: process.env.HOST ?? '0.0.0.0',

  /** Whether the intelligence layer can run at all. Safe to expose as a boolean. */
  hasGeminiKey: GEMINI_API_KEY !== null,

  /** Comma-separated allowlist. Empty means same-origin only, which is the default. */
  CORS_ORIGINS: (process.env.CORS_ORIGINS ?? '')
    .split(',').map((value) => value.trim()).filter(Boolean),
};

/**
 * Deliberately not on the `env` object: a bare export is harder to leak by
 * accident than a property, because `JSON.stringify(env)` cannot reach it.
 */
export const getGeminiKey = () => GEMINI_API_KEY;

/**
 * Report configuration problems at boot rather than on the first request.
 * A missing key is fatal in production and a warning in development, so the
 * landing page and the rest of the app can still be worked on without one.
 */
export function validateEnv() {
  const problems = [];

  if (!env.hasGeminiKey) {
    problems.push(
      'GEMINI_API_KEY is not set. The chat endpoint will return AI_UNAVAILABLE. '
      + 'Copy .env.example to .env and add a key from https://aistudio.google.com/apikey',
    );
  }

  if (!Number.isInteger(env.PORT) || env.PORT < 1 || env.PORT > 65535) {
    problems.push(`PORT is not a valid port number: ${process.env.PORT}`);
  }

  if (problems.length === 0) return;

  if (env.isProduction) {
    for (const problem of problems) logger.error('Configuration error', { problem });
    throw new Error('Refusing to start in production with an invalid configuration.');
  }

  for (const problem of problems) logger.warn('Configuration warning', { problem });
}
