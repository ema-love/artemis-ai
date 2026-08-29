/**
 * The one error type that crosses a layer boundary.
 *
 * A service throws AppError when it knows what the user should be told. The
 * error handler turns it into a response. Anything else that reaches the
 * handler is treated as an internal fault: it is logged in full and answered
 * with a generic message, because an unexpected exception's text was written
 * for a developer and may name a file path, a query or a key.
 *
 * `message` is always safe to show a person. `detail` never leaves the server.
 */
export class AppError extends Error {
  /**
   * @param {string} code    stable machine-readable code, SCREAMING_SNAKE
   * @param {string} message user-facing text, in Artemis's voice
   * @param {{status?: number, detail?: unknown, retryable?: boolean}} [options]
   */
  constructor(code, message, { status = 500, detail, retryable = false } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.detail = detail;
    this.retryable = retryable;
    this.expected = true;   // distinguishes "we threw this" from "this escaped"
  }
}

/* Constructors for the failures Artemis actually has. Named so a call site
   reads as a decision rather than as a status code. */

export const badRequest = (message, detail) =>
  new AppError('INVALID_REQUEST', message, { status: 400, detail });

export const unauthorized = (message = 'You need to be signed in for that.') =>
  new AppError('UNAUTHORIZED', message, { status: 401 });

export const notFound = (message = 'That does not exist.') =>
  new AppError('NOT_FOUND', message, { status: 404 });

export const tooManyRequests = (message, detail) =>
  new AppError('RATE_LIMITED', message, { status: 429, detail, retryable: true });

/** The intelligence layer failed. The user learns nothing about why. */
export const aiServiceError = (detail) =>
  new AppError('AI_SERVICE_ERROR', 'Something interrupted the signal. Try that again.',
    { status: 502, detail, retryable: true });

/** The intelligence layer is not configured — a deployment fault, not a user's. */
export const aiUnavailable = (detail) =>
  new AppError('AI_UNAVAILABLE', 'Artemis is not connected to her intelligence layer right now.',
    { status: 503, detail, retryable: true });
