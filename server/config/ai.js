/**
 * Model configuration.
 *
 * Model names live here and nowhere else. Scattering `'gemini-…'` through the
 * codebase makes a model upgrade a search-and-replace across files, and makes
 * it impossible to answer "what are we actually running?" without grepping.
 *
 * Everything is overridable by environment variable, so a deployment can move
 * models without a code change.
 */

export const AI_CONFIG = {
  /** Fast and inexpensive; suits short conversational turns. */
  defaultModel: process.env.GEMINI_MODEL ?? 'gemini-flash-latest',

  /** Tried once if the default is unavailable or overloaded. */
  fallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash',

  /**
   * Generation parameters.
   * temperature 0.7 — Artemis should sound like a person rather than a manual,
   * but security guidance must not drift, so this stays below conversational
   * defaults.
   */
  temperature: Number(process.env.GEMINI_TEMPERATURE ?? 0.7),
  topP: Number(process.env.GEMINI_TOP_P ?? 0.95),
  maxOutputTokens: Number(process.env.GEMINI_MAX_OUTPUT_TOKENS ?? 4096),

  /**
   * Newer Gemini flash models "think" before answering, and that reasoning is
   * billed against maxOutputTokens. Left unbounded it can consume the whole
   * budget and return an empty or truncated reply. A modest cap keeps enough
   * tokens for the actual answer. 0 disables thinking where the model allows it.
   */
  thinkingBudget: Number(process.env.GEMINI_THINKING_BUDGET ?? 512),

  /** Abort rather than let a request hang a browser connection open. */
  timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS ?? 30_000),

  /**
   * Context strategy — a cost and quality control, not just a limit.
   * Sending an entire conversation on every turn grows linearly in price and
   * buries the current question. Older turns will be summarised rather than
   * sent verbatim once summarisation exists (Phase 05).
   */
  context: {
    maxHistoryMessages: Number(process.env.GEMINI_MAX_HISTORY ?? 12),
    maxHistoryChars: Number(process.env.GEMINI_MAX_HISTORY_CHARS ?? 12_000),
  },

  /** Input bounds, enforced before a request ever reaches the model. */
  limits: {
    maxMessageChars: 4000,
    minMessageChars: 1,
  },
};
