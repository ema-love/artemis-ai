/**
 * Authentication: the security mechanism end to end, over HTTP.
 *
 * These exercise the real hashing, the real session cookies and the real
 * validation. Only the storage underneath is in-memory — which is exactly what
 * a later phase swaps, so testing behaviour here stays valid across that swap.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { userStore } from '../server/services/userStore.js';
import { sessionStore } from '../server/services/sessionStore.js';

let server, base;

before(async () => {
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());
beforeEach(() => { userStore._clear(); sessionStore._clear(); });

const post = (path, body, cookie) => fetch(`${base}${path}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
  body: JSON.stringify(body),
});
const sessionCookie = (res) => (res.headers.get('set-cookie') ?? '').split(';')[0];

test('signup creates a user, sets an HttpOnly cookie, and never returns the hash', async () => {
  const res = await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'longenough1' });
  assert.equal(res.status, 201);

  const setCookie = res.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);

  const body = await res.json();
  assert.equal(body.user.email, 'ada@x.com');
  assert.ok(!('passwordHash' in body.user));
  assert.ok(!JSON.stringify(body).includes('scrypt'));
});

test('the session cookie authenticates /me', async () => {
  const signup = await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'longenough1' });
  const cookie = sessionCookie(signup);

  const me = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
  assert.equal((await me.json()).user.email, 'ada@x.com');

  const anon = await fetch(`${base}/api/auth/me`);
  assert.equal((await anon.json()).user, null);
});

test('login rejects a wrong password and an unknown email identically', async () => {
  await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'longenough1' });

  const wrongPw = await post('/api/auth/login', { email: 'ada@x.com', password: 'wrongwrong' });
  const noUser = await post('/api/auth/login', { email: 'ghost@x.com', password: 'whatever1' });

  assert.equal(wrongPw.status, 401);
  assert.equal(noUser.status, 401);
  // Anti-enumeration: the two failures are indistinguishable.
  assert.deepEqual(await wrongPw.json(), await noUser.json());
});

test('login is case-insensitive on email', async () => {
  await post('/api/auth/signup', { name: 'Ada', email: 'Ada@X.com', password: 'longenough1' });
  const res = await post('/api/auth/login', { email: 'ada@x.com', password: 'longenough1' });
  assert.equal(res.status, 200);
});

test('duplicate signup is rejected', async () => {
  await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'longenough1' });
  const dup = await post('/api/auth/signup', { name: 'Bo', email: 'ada@x.com', password: 'longenough1' });
  assert.equal(dup.status, 400);
});

test('signup validates its inputs', async () => {
  const short = await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'short' });
  assert.equal(short.status, 400);
  const badEmail = await post('/api/auth/signup', { name: 'Ada', email: 'nope', password: 'longenough1' });
  assert.equal(badEmail.status, 400);
  const noName = await post('/api/auth/signup', { name: '', email: 'ada@x.com', password: 'longenough1' });
  assert.equal(noName.status, 400);
});

test('logout revokes the session server-side', async () => {
  const signup = await post('/api/auth/signup', { name: 'Ada', email: 'ada@x.com', password: 'longenough1' });
  const cookie = sessionCookie(signup);

  await post('/api/auth/logout', {}, cookie);

  // The same cookie must no longer resolve — the session is gone, not just the
  // browser's copy of the cookie.
  const me = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
  assert.equal((await me.json()).user, null);
});

test('a tampered session token does not authenticate', async () => {
  const me = await fetch(`${base}/api/auth/me`, { headers: { Cookie: 'artemis_session=forged-token-value' } });
  assert.equal((await me.json()).user, null);
});
