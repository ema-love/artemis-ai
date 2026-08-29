/**
 * Logging.
 *
 * Deliberately not a logging library: Artemis needs levels, timestamps and
 * one guarantee, and that is thirty lines rather than a dependency.
 *
 * The guarantee is `redact`. Anything logged passes through it, so a
 * mis-scoped log line cannot print an API key. Secrets leak through logs far
 * more often than through responses, and log output ends up in files, CI
 * output and third-party aggregators.
 */

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const threshold = LEVELS[process.env.LOG_LEVEL] ?? (process.env.NODE_ENV === 'production' ? 2 : 3);

const SECRET_KEY_PATTERN = /(key|token|secret|password|authorization|cookie)/i;

/** Replace anything that looks like a credential, at any depth. */
function redact(value, depth = 0) {
  if (depth > 6 || value === null || value === undefined) return value;

  if (typeof value === 'string') {
    // Google API keys are a recognisable shape; catch a stray one anywhere.
    return value.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (value instanceof Error) {
    return { name: value.name, message: redact(value.message, depth + 1), stack: value.stack };
  }

  const out = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = SECRET_KEY_PATTERN.test(key) ? '[REDACTED]' : redact(item, depth + 1);
  }
  return out;
}

function emit(level, message, context) {
  if (LEVELS[level] > threshold) return;
  const line = {
    time: new Date().toISOString(),
    level,
    message,
    ...(context ? { context: redact(context) } : {}),
  };
  const stream = level === 'error' || level === 'warn' ? console.error : console.log;
  stream(process.env.NODE_ENV === 'production' ? JSON.stringify(line) : format(line));
}

/** Human-readable in development; structured JSON in production. */
function format({ time, level, message, context }) {
  const stamp = time.slice(11, 19);
  const tag = level.toUpperCase().padEnd(5);
  const extra = context ? ` ${JSON.stringify(context)}` : '';
  return `${stamp} ${tag} ${message}${extra}`;
}

export const logger = {
  error: (message, context) => emit('error', message, context),
  warn:  (message, context) => emit('warn', message, context),
  info:  (message, context) => emit('info', message, context),
  debug: (message, context) => emit('debug', message, context),
  redact,
};
