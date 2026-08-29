/**
 * HTTP surface: validation, error shapes, honest capability reporting, and the
 * public/private boundary over the wire. Uses the app directly (no port) and
 * runs without a Gemini key — the chat route is asserted to fail *gracefully*.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

let server;
let base;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server?.close());

const post = (path, body) => fetch(`${base}${path}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

test('GET /api/health reports liveness and intelligence honestly', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(typeof body.intelligence, 'boolean');
});

test('GET /api/agents returns public metadata only', async () => {
  const res = await fetch(`${base}/api/agents`);
  const body = await res.json();
  assert.equal(body.agents.length, 3);
  assert.ok(!JSON.stringify(body).includes('systemInstruction'));
  assert.ok(!JSON.stringify(body).includes('BOUNDARIES'));
});

test('POST /api/chat rejects an empty message with a 400', async () => {
  const res = await post('/api/chat', { message: '   ', agent: 'cyber-sentinel' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_REQUEST');
});

test('POST /api/chat rejects an oversized message', async () => {
  const res = await post('/api/chat', { message: 'x'.repeat(5000), agent: 'cyber-sentinel' });
  assert.equal(res.status, 400);
});

test('POST /api/chat rejects an unknown agent', async () => {
  const res = await post('/api/chat', { message: 'hi', agent: 'malicious' });
  assert.equal(res.status, 400);
});

test('POST /api/chat rejects a malformed conversationId', async () => {
  const res = await post('/api/chat', { message: 'hi', agent: 'cyber-sentinel', conversationId: 'not-a-uuid' });
  assert.equal(res.status, 400);
});

test('POST /api/chat without a key fails gracefully, not with a stack trace', async () => {
  const res = await post('/api/chat', { message: 'What is phishing?', agent: 'cyber-sentinel' });
  // 503 when unconfigured (this environment), or a real reply when a key is present.
  if (res.status === 503) {
    const body = await res.json();
    assert.equal(body.error.code, 'AI_UNAVAILABLE');
    assert.ok(!JSON.stringify(body).match(/AIza|apiKey|stack/i), 'must not leak internals');
  } else {
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.message && body.conversationId);
  }
});

test('an unknown endpoint returns the standard 404 shape', async () => {
  const res = await fetch(`${base}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.code, 'NOT_FOUND');
});

test('the landing page is served at /', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Know the web/i);
});
