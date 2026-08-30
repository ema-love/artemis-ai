/**
 * Persistence — the Phase 08 guarantees.
 *
 * These use a temp FILE database (not :memory:) so they can prove the point
 * that matters: data written by one connection is still there after the
 * connection closes and reopens — i.e. it survives a restart. They also prove
 * the ownership cascade: deleting a user erases everything they owned, with no
 * orphans left behind.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A dedicated temp DB for this file, set BEFORE importing anything that opens it.
const dir = mkdtempSync(join(tmpdir(), 'artemis-test-'));
process.env.DATABASE_PATH = join(dir, 'test.db');

const { getDb, closeDb, _resetDb } = await import('../server/db/db.js');
const { userStore } = await import('../server/services/userStore.js');
const { sessionStore } = await import('../server/services/sessionStore.js');
const { conversationStore } = await import('../server/services/conversationStore.js');
const { savedStore } = await import('../server/services/savedStore.js');

before(() => getDb());
after(() => { closeDb(); rmSync(dir, { recursive: true, force: true }); });
beforeEach(() => _resetDb());

test('data written before a close is still there after reopening (survives restart)', () => {
  const user = userStore.create({ name: 'Ada', email: 'ada@x.com', passwordHash: 'scrypt$1$1$1$aaa$bbb' });
  const conv = conversationStore.create({ userId: user.id, agent: 'cyber-sentinel' });
  conversationStore.addMessage(conv.id, { role: 'user', content: 'hello' });

  // Simulate a restart: drop the connection, open a fresh one.
  closeDb();
  getDb();

  const reloaded = userStore.findByEmail('ada@x.com');
  assert.equal(reloaded?.name, 'Ada');
  const conversation = conversationStore.get(conv.id);
  assert.equal(conversation.messages.length, 1);
  assert.equal(conversation.messages[0].content, 'hello');
});

test('deleting a user cascades to sessions, conversations, messages and saved items', () => {
  const user = userStore.create({ name: 'Bo', email: 'bo@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  const token = sessionStore.create(user.id);
  const conv = conversationStore.create({ userId: user.id, agent: 'auto' });
  conversationStore.addMessage(conv.id, { role: 'user', content: 'hi' });
  savedStore.add(user.id, { type: 'district', ref: 'yaba', title: 'Yaba' });

  userStore.delete(user.id);

  assert.equal(sessionStore.resolve(token), null);
  assert.equal(conversationStore.get(conv.id), null);
  assert.equal(savedStore.count(user.id), 0);
  // No orphan messages left behind.
  const orphanMessages = getDb().prepare('SELECT COUNT(*) AS n FROM messages').get().n;
  assert.equal(orphanMessages, 0);
});

test('idempotent saves are enforced by the database, not just the app', () => {
  const user = userStore.create({ name: 'C', email: 'c@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  savedStore.add(user.id, { type: 'district', ref: 'yaba', title: 'Yaba' });
  savedStore.add(user.id, { type: 'district', ref: 'yaba', title: 'Yaba (again)' });
  assert.equal(savedStore.count(user.id), 1);
});

test('the email uniqueness constraint prevents a duplicate account', () => {
  userStore.create({ name: 'D', email: 'd@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  assert.throws(() => userStore.create({ name: 'D2', email: 'D@X.com', passwordHash: 'scrypt$1$1$1$a$b' }));
});

test('history for the model is bounded and ordered oldest-first after persistence', () => {
  const user = userStore.create({ name: 'E', email: 'e@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  const conv = conversationStore.create({ userId: user.id, agent: 'auto' });
  for (let i = 0; i < 10; i += 1) {
    conversationStore.addMessage(conv.id, { role: i % 2 ? 'assistant' : 'user', content: `msg ${i}` });
  }
  const history = conversationStore.getHistoryForModel(conv.id, { maxMessages: 4, maxChars: 100000 });
  assert.equal(history.length, 4);
  assert.equal(history.at(-1).text, 'msg 9');   // most recent kept, oldest-first order
  assert.equal(history[0].text, 'msg 6');
});

test('clearForUser deletes only that user’s conversations', () => {
  const ada = userStore.create({ name: 'Ada', email: 'ada2@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  const bo = userStore.create({ name: 'Bo', email: 'bo2@x.com', passwordHash: 'scrypt$1$1$1$a$b' });
  conversationStore.create({ userId: ada.id, agent: 'auto' });
  conversationStore.create({ userId: ada.id, agent: 'auto' });
  conversationStore.create({ userId: bo.id, agent: 'auto' });

  conversationStore.clearForUser(ada.id);
  assert.equal(conversationStore.listForUser(ada.id).length, 0);
  assert.equal(conversationStore.listForUser(bo.id).length, 1);
});
