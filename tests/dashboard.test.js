/**
 * Dashboard routes: authentication guards, per-user scoping, and the security
 * self-check. The security model (MP06 §62–63) is the important thing here —
 * a user can only ever reach their own data.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { userStore } from '../server/services/userStore.js';
import { sessionStore } from '../server/services/sessionStore.js';
import { savedStore } from '../server/services/savedStore.js';
import { conversationStore } from '../server/services/conversationStore.js';

let server, base;
before(async () => { const app = createApp(); await new Promise((r) => { server = app.listen(0, '127.0.0.1', r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server?.close());
beforeEach(() => { userStore._clear(); sessionStore._clear(); savedStore._clear(); conversationStore._clear(); });

async function signup(email) {
  const res = await fetch(`${base}/api/auth/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'T', email, password: 'longenough1' }) });
  return (res.headers.get('set-cookie') ?? '').split(';')[0];
}
const authed = (cookie, path, opts = {}) => fetch(`${base}${path}`, { ...opts, headers: { 'Content-Type': 'application/json', Cookie: cookie, ...(opts.headers ?? {}) } });

test('every dashboard route requires a session', async () => {
  for (const path of ['/api/conversations', '/api/saved', '/api/profile', '/api/settings', '/api/security-health']) {
    const res = await fetch(`${base}${path}`);
    assert.equal(res.status, 401, `${path} should require auth`);
  }
});

test('saved items are scoped to the owner — no cross-user access', async () => {
  const ada = await signup('ada@x.com');
  const bo = await signup('bo@x.com');

  await authed(ada, '/api/saved', { method: 'POST', body: JSON.stringify({ type: 'district', ref: 'yaba', title: 'Yaba' }) });

  const adaList = await (await authed(ada, '/api/saved')).json();
  const boList = await (await authed(bo, '/api/saved')).json();
  assert.equal(adaList.saved.length, 1);
  assert.equal(boList.saved.length, 0, 'Bo must not see Ada’s saved items');
});

test('saving the same item twice is idempotent', async () => {
  const ada = await signup('ada@x.com');
  const item = { type: 'district', ref: 'yaba', title: 'Yaba' };
  await authed(ada, '/api/saved', { method: 'POST', body: JSON.stringify(item) });
  await authed(ada, '/api/saved', { method: 'POST', body: JSON.stringify(item) });
  const list = await (await authed(ada, '/api/saved')).json();
  assert.equal(list.saved.length, 1);
});

test('a conversation is private to its owner', async () => {
  const ada = await signup('ada@x.com');
  const bo = await signup('bo@x.com');
  // Ada starts a conversation via chat (no key needed: the store records the user turn first;
  // even if the model errors, the conversation exists). We create directly instead:
  const conv = conversationStore.create({ userId: userStore.findByEmail('ada@x.com').id, agent: 'cyber-sentinel' });
  conversationStore.addMessage(conv.id, { role: 'user', content: 'hi' });

  const adaGet = await authed(ada, `/api/conversations/${conv.id}`);
  const boGet = await authed(bo, `/api/conversations/${conv.id}`);
  assert.equal(adaGet.status, 200);
  assert.equal(boGet.status, 404, 'Bo must get 404, not another user’s conversation');
});

test('onboarding preferences persist via settings', async () => {
  const ada = await signup('ada@x.com');
  await authed(ada, '/api/settings', { method: 'PATCH', body: JSON.stringify({ onboarded: true, interests: ['cyber'], responseStyle: 'quick' }) });
  const { settings } = await (await authed(ada, '/api/settings')).json();
  assert.equal(settings.onboarded, true);
  assert.deepEqual(settings.interests, ['cyber']);
  assert.equal(settings.responseStyle, 'quick');
});

test('settings rejects an unknown response style', async () => {
  const ada = await signup('ada@x.com');
  const res = await authed(ada, '/api/settings', { method: 'PATCH', body: JSON.stringify({ responseStyle: 'shout' }) });
  assert.equal(res.status, 400);
});

test('security check scores transparently and never assumes safety', async () => {
  const ada = await signup('ada@x.com');
  const res = await authed(ada, '/api/security-health', { method: 'POST', body: JSON.stringify({ answers: { mfa: 'enabled' } }) });
  const { result } = await res.json();
  assert.ok(result.score > 0 && result.score < result.maxScore);
  // Unanswered checks are UNKNOWN, not GOOD.
  const recovery = result.findings.find((f) => f.id === 'recovery');
  assert.equal(recovery.status, 'UNKNOWN');
  assert.match(result.disclaimer, /not a device scan|self-check/i);
});

test('profile exposes counts but never the password hash', async () => {
  const ada = await signup('ada@x.com');
  const { profile } = await (await authed(ada, '/api/profile')).json();
  assert.ok('counts' in profile);
  assert.ok(!JSON.stringify(profile).includes('scrypt'));
  assert.ok(!('passwordHash' in profile));
});
