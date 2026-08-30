/**
 * API client — the only module in the frontend that calls `fetch`.
 *
 * Everything above this layer works with plain objects and thrown ApiErrors.
 * Nothing above it knows about HTTP status codes, request shapes, or that
 * Gemini exists at all. That separation is the point: when the backend moves,
 * or a response starts streaming, this file changes and the UI does not.
 *
 * Every method:
 *   · aborts on a timeout, so a hung request can never leave a button locked
 *   · normalises failures into one ApiError shape
 *   · never surfaces a raw server message that was not meant for a person
 */

import { API_BASE, REQUEST_TIMEOUT_MS } from './config.js';

/**
 * A failure the UI can render directly.
 * `code` is for logic, `message` is for people.
 */
export class ApiError extends Error {
  constructor({ code = 'UNKNOWN', message = 'Something went wrong.', status = 0, retryable = false }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

/** Messages Artemis says when the network fails, in her own voice. */
const TRANSPORT_ERRORS = {
  timeout: {
    code: 'TIMEOUT',
    message: 'That took longer than it should have. Try again.',
    retryable: true,
  },
  offline: {
    code: 'OFFLINE',
    message: 'No connection. Check your network and try again.',
    retryable: true,
  },
  network: {
    code: 'NETWORK_ERROR',
    message: 'Something interrupted the signal. Try that again.',
    retryable: true,
  },
  malformed: {
    code: 'MALFORMED_RESPONSE',
    message: 'The reply came back garbled. Try that again.',
    retryable: true,
  },
};

async function request(path, { method = 'GET', body, signal, timeout = REQUEST_TIMEOUT_MS } = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError(TRANSPORT_ERRORS.offline);
  }

  // One controller for both the caller's signal and our timeout, so whichever
  // fires first aborts the request.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('timeout'), timeout);
  signal?.addEventListener('abort', () => controller.abort(signal.reason), { once: true });

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      // Send the session cookie once real authentication exists. Harmless now.
      credentials: 'same-origin',
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.reason === 'timeout') throw new ApiError(TRANSPORT_ERRORS.timeout);
    if (error?.name === 'AbortError') throw error;   // caller cancelled; let it through
    throw new ApiError(TRANSPORT_ERRORS.network);
  } finally {
    clearTimeout(timer);
  }

  // A body is not guaranteed on an error, and a proxy can return HTML for a
  // 502. Parsing defensively keeps a gateway page from crashing the client.
  let payload = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      throw new ApiError({ ...TRANSPORT_ERRORS.malformed, status: response.status });
    }
  }

  if (!response.ok) {
    const problem = payload?.error;
    throw new ApiError({
      code: problem?.code ?? `HTTP_${response.status}`,
      // Only a message the server explicitly shaped for a person is shown.
      // Anything else falls back to Artemis's own wording.
      message: problem?.message ?? 'Something interrupted the signal. Try that again.',
      status: response.status,
      retryable: response.status >= 500 || response.status === 429,
    });
  }

  if (payload === null) throw new ApiError({ ...TRANSPORT_ERRORS.malformed, status: response.status });
  return payload;
}

/* -- Public surface --------------------------------------------------------
   Named by intent, not by endpoint. A caller asks for a chat reply; it does
   not know the path, the verb or the payload shape. */

export const api = {
  /** Liveness plus whether the intelligence layer is actually configured. */
  health: () => request('/health'),

  /** Public agent metadata. System instructions stay on the server. */
  getAgents: () => request('/agents'),

  /**
   * Send one message and get Artemis's reply.
   * @param {{message: string, agent: string, conversationId?: string|null, signal?: AbortSignal}} input
   */
  chat: ({ message, agent, conversationId = null, signal }) =>
    request('/chat', {
      method: 'POST',
      body: { message, agent, conversationId },
      signal,
    }),

  /* -- Authentication (Phase 03) -----------------------------------------
     The session lives in an HTTP-only cookie the browser attaches
     automatically; these methods never see or return a token. */

  signup: ({ name, email, password }) =>
    request('/auth/signup', { method: 'POST', body: { name, email, password } }),

  login: ({ email, password }) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  logout: () => request('/auth/logout', { method: 'POST' }),

  /** Who is signed in, from the session cookie. { user: null } when nobody is. */
  me: () => request('/auth/me'),

  /* -- Dashboard (Phase 06) · all per-user, session-scoped ---------------- */

  listConversations: () => request('/conversations'),
  getConversation:   (id) => request(`/conversations/${encodeURIComponent(id)}`),
  deleteConversation:(id) => request(`/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearConversations: () => request('/conversations', { method: 'DELETE' }),
  deleteAccount: () => request('/account', { method: 'DELETE' }),

  listSaved:  () => request('/saved'),
  addSaved:   (item) => request('/saved', { method: 'POST', body: item }),
  removeSaved:(id) => request(`/saved/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getProfile:   () => request('/profile'),
  patchProfile: (patch) => request('/profile', { method: 'PATCH', body: patch }),

  getSettings:   () => request('/settings'),
  patchSettings: (patch) => request('/settings', { method: 'PATCH', body: patch }),

  getSecurityQuestions: () => request('/security-health'),
  runSecurityCheck:     (answers) => request('/security-health', { method: 'POST', body: { answers } }),

  /* -- Field Guide (Phase 07) · public, read-only ------------------------- */

  getDiscoveries: ({ category, q } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/discoveries${qs ? `?${qs}` : ''}`);
  },
  getDiscovery: (slug) => request(`/discoveries/${slug}`),   // slug is path-shaped, already safe
  searchDiscoveries: (q) => request(`/discoveries/search?q=${encodeURIComponent(q)}`),
  getFieldNotes: () => request('/field-notes'),
  getCategories: () => request('/categories'),
};

function notImplemented(name, phase) {
  return Promise.reject(new ApiError({
    code: 'NOT_IMPLEMENTED',
    message: `That part of Artemis is not built yet. (${name} — Phase ${phase}.)`,
  }));
}
