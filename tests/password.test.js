/**
 * Password hashing primitives.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../server/lib/password.js';

test('a correct password verifies against its hash', async () => {
  const hash = await hashPassword('correct horse battery staple');
  assert.equal(await verifyPassword('correct horse battery staple', hash), true);
});

test('a wrong password does not verify', async () => {
  const hash = await hashPassword('correct horse battery staple');
  assert.equal(await verifyPassword('Correct Horse Battery Staple', hash), false);
});

test('the same password hashes differently each time (per-hash salt)', async () => {
  assert.notEqual(await hashPassword('same'), await hashPassword('same'));
});

test('a malformed stored hash fails closed, without throwing', async () => {
  assert.equal(await verifyPassword('x', 'not-a-valid-hash'), false);
  assert.equal(await verifyPassword('x', ''), false);
  assert.equal(await verifyPassword('x', 'bcrypt$1$2$3'), false);
});

test('the hash records its algorithm and parameters', async () => {
  const hash = await hashPassword('x');
  assert.match(hash, /^scrypt\$\d+\$\d+\$\d+\$/);
});
