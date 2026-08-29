/**
 * Security-relevant behaviour that must not regress: secret redaction, and the
 * error handler's refusal to leak internals.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logger } from '../server/lib/logger.js';
import { AppError, aiServiceError } from '../server/lib/AppError.js';

test('logger redacts keys by name and by shape, at depth', () => {
  const out = logger.redact({
    apiKey: 'AIzaSyABCDEFGHIJKLMNOPQRSTUVWXYZ1234567',
    token: 'secret-token',
    nested: { authorization: 'Bearer abc', text: 'inline AIzaSyABCDEFGHIJKLMNOPQRSTUVWXYZ1234567 here' },
    safe: 'visible',
  });
  assert.equal(out.apiKey, '[REDACTED]');
  assert.equal(out.token, '[REDACTED]');
  assert.equal(out.nested.authorization, '[REDACTED]');
  assert.match(out.nested.text, /\[REDACTED_KEY\]/);
  assert.equal(out.safe, 'visible');
});

test('an AppError keeps its private detail separate from its public message', () => {
  const err = aiServiceError('gemini said: quota exceeded for project 12345');
  assert.equal(err.message, 'Something interrupted the signal. Try that again.');
  assert.match(err.detail, /quota exceeded/);
  assert.equal(err.status, 502);
});

test('AppError constructors set sane status codes', () => {
  assert.equal(new AppError('X', 'y', { status: 418 }).status, 418);
});
