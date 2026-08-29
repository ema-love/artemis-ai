/**
 * The only module that talks to Gemini.
 *
 * Nothing else in the codebase imports the SDK. If Artemis ever moves to a
 * different model provider, or the SDK's surface changes, this file changes
 * and nothing above it does — the orchestrator asks for "a response given a
 * system instruction, history and a message", and does not care how that is
 * produced.
 *
 * The API key is read from exactly one place (config/env's getGeminiKey) and
 * used in exactly one place (here). It is never logged, never returned, and
 * never attached to an error that leaves this file.
 */

import { GoogleGenAI } from '@google/genai';
import { getGeminiKey, env } from '../config/env.js';
import { AI_CONFIG } from '../config/ai.js';
import { aiServiceError, aiUnavailable } from '../lib/AppError.js';
import { logger } from '../lib/logger.js';

/** Lazily constructed so the server can boot (and serve the landing page)
 *  without a key. Created on first use, once a key is confirmed present. */
let client = null;

function getClient() {
  const key = getGeminiKey();
  if (!key) {
    // A deployment fault, not a user's. The message says nothing about the key.
    throw aiUnavailable('GEMINI_API_KEY is not configured');
  }
  if (!client) client = new GoogleGenAI({ apiKey: key });
  return client;
}

export const geminiService = {
  /** True when a key is present. Lets callers branch without catching. */
  isConfigured: () => env.hasGeminiKey,

  /**
   * Generate one complete response.
   *
   * @param {object}   input
   * @param {string}   input.systemInstruction  composed server-side; never from the client
   * @param {Array<{role: 'user'|'model', text: string}>} input.history  prior turns, oldest first
   * @param {string}   input.message            the current user message
   * @param {AbortSignal} [input.signal]
   * @returns {Promise<{text: string, model: string, finishReason: string|null}>}
   */
  async generateResponse({ systemInstruction, history = [], message, signal, grounding = false }) {
    const contents = [
      ...history.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const params = {
      contents,
      config: {
        systemInstruction,
        temperature: AI_CONFIG.temperature,
        topP: AI_CONFIG.topP,
        maxOutputTokens: AI_CONFIG.maxOutputTokens,
        // Cap internal reasoning so it cannot eat the whole output budget.
        thinkingConfig: { thinkingBudget: AI_CONFIG.thinkingBudget },
        abortSignal: signal,
        // Live web search, when the orchestrator asked for it. Enabling the
        // tool does not force a search — the model decides — and the sources it
        // returns are read back from grounding metadata by webSearch.js.
        ...(grounding ? { tools: [{ googleSearch: {} }] } : {}),
      },
    };

    // Try the default model; fall back once on an availability failure. A
    // fallback on a *content* failure would be pointless — the same input
    // fails the same way — so only transient/availability errors retry.
    try {
      return await call(AI_CONFIG.defaultModel, params);
    } catch (error) {
      if (isAvailabilityError(error) && AI_CONFIG.fallbackModel !== AI_CONFIG.defaultModel) {
        logger.warn('Primary model unavailable, trying fallback', {
          primary: AI_CONFIG.defaultModel,
          fallback: AI_CONFIG.fallbackModel,
        });
        return await call(AI_CONFIG.fallbackModel, params);
      }
      throw error;
    }
  },

  /**
   * Streaming variant. Yields text chunks as they arrive.
   *
   * Present now so the chat architecture is not coupled to whole-response
   * replies — the API contract and the UI already model a streaming state.
   * The HTTP layer does not expose it until Phase 05 (see routes/chat.js).
   *
   * @returns {AsyncGenerator<string>}
   */
  async *streamResponse({ systemInstruction, history = [], message, signal }) {
    const ai = getClient();
    const contents = [
      ...history.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
      { role: 'user', parts: [{ text: message }] },
    ];

    let stream;
    try {
      stream = await ai.models.generateContentStream({
        model: AI_CONFIG.defaultModel,
        contents,
        config: {
          systemInstruction,
          temperature: AI_CONFIG.temperature,
          maxOutputTokens: AI_CONFIG.maxOutputTokens,
          thinkingConfig: { thinkingBudget: AI_CONFIG.thinkingBudget },
          abortSignal: signal,
        },
      });
    } catch (error) {
      throw wrap(error);
    }

    try {
      for await (const chunk of stream) {
        if (chunk?.text) yield chunk.text;
      }
    } catch (error) {
      throw wrap(error);
    }
  },
};

/** One model call, with the response normalised to a small stable shape. */
async function call(model, params) {
  const ai = getClient();
  let response;
  try {
    response = await ai.models.generateContent({ model, ...params });
  } catch (error) {
    throw wrap(error);
  }

  const text = response?.text?.trim();
  if (!text) {
    // Empty completions are usually a safety block or a token cutoff. The
    // reason is logged; the user gets Artemis's generic recovery line.
    const finishReason = response?.candidates?.[0]?.finishReason ?? 'EMPTY';
    logger.warn('Model returned no text', { model, finishReason });
    throw aiServiceError(`empty completion (${finishReason})`);
  }

  return { text, model, finishReason: response?.candidates?.[0]?.finishReason ?? null, raw: response };
}

/** Availability/transient failures worth a fallback or a retry. */
function isAvailabilityError(error) {
  const status = error?.status ?? error?.code;
  if (status === 429 || status === 503 || status === 500) return true;
  const message = String(error?.message ?? '').toLowerCase();
  return message.includes('overloaded') || message.includes('unavailable');
}

/**
 * Convert any SDK/network failure into an AppError whose message is safe to
 * show. The original is preserved as `detail` for server-side logging and
 * never reaches the client.
 */
function wrap(error) {
  if (error?.expected) return error;                 // already an AppError
  if (error?.name === 'AbortError') return error;    // caller cancelled
  if (!getGeminiKey()) return aiUnavailable('missing key');
  return aiServiceError(error?.message ?? 'gemini call failed');
}
