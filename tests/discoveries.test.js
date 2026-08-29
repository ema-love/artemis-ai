/**
 * Field Guide knowledge base — the MP07 honesty guarantees, in code.
 *
 * The tests that matter most are the ones that prove Artemis does NOT invent:
 * a nonsense query returns empty, an unknown slug is a 404, and every factual
 * record carries a source and an honest verification status.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { DISCOVERIES } from '../server/data/discoveries.js';
import { discoveryService } from '../server/services/discoveryService.js';

let server, base;
before(async () => { const app = createApp(); await new Promise((r) => { server = app.listen(0, '127.0.0.1', r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server?.close());

test('every factual discovery carries at least one source (§39, §77)', () => {
  for (const d of DISCOVERIES) {
    assert.ok(Array.isArray(d.sources) && d.sources.length >= 1, `${d.id} has no source`);
    for (const s of d.sources) assert.ok(s.title && s.type, `${d.id} has a malformed source`);
  }
});

test('every discovery has an honest verification status — never a bare "true"', () => {
  const valid = new Set(['VERIFIED', 'PARTIALLY_VERIFIED', 'NEEDS_REVIEW', 'ARCHIVED']);
  for (const d of DISCOVERIES) {
    assert.ok(valid.has(d.verificationStatus), `${d.id} has an invalid status`);
    assert.ok(d.currency, `${d.id} is missing a currency caveat`);
  }
});

test('the schema is location-based, not Nigeria-hardcoded (§61)', () => {
  for (const d of DISCOVERIES) {
    assert.ok(d.location?.country && d.location?.city, `${d.id} missing structured location`);
    assert.ok(!('isNigeria' in d), 'must not hardcode isNigeria');
  }
  // Not everything is in Lagos — at least one national entry (§59).
  assert.ok(DISCOVERIES.some((d) => d.location.city !== 'Lagos'));
});

test('search returns empty for something not in the data — never invents (§81)', async () => {
  const res = await fetch(`${base}/api/discoveries/search?q=atlantis%20casino%20resort`);
  const body = await res.json();
  assert.equal(body.results.length, 0);
  assert.equal(body.empty, true);
});

test('search ranks the right records for a real query', () => {
  const names = discoveryService.search('space research satellite').map((d) => d.name);
  assert.ok(names[0].includes('Space'), 'NASRDA should top a space query');
});

test('an unknown discovery slug is a 404, not an invented place (§51)', async () => {
  const res = await fetch(`${base}/api/discoveries/lagos/imaginary-hub`);
  assert.equal(res.status, 404);
});

test('a real discovery returns with its sources and related edges', async () => {
  const res = await fetch(`${base}/api/discoveries/lagos/university-of-lagos`);
  const body = await res.json();
  assert.equal(body.discovery.name, 'University of Lagos');
  assert.equal(body.discovery.verificationStatus, 'VERIFIED');
  assert.ok(body.discovery.sources.length >= 1);
  assert.ok(body.related.length >= 1);
  assert.ok(body.disclaimer);
});

test('the list carries the honesty disclaimer and real categories', async () => {
  const res = await fetch(`${base}/api/discoveries`);
  const body = await res.json();
  assert.ok(body.discoveries.length >= 6);
  assert.match(body.disclaimer, /not.*checked|confirm|current/i);
  assert.ok(body.categories.length >= 3);
});

test('category filter rejects an unknown category', async () => {
  const res = await fetch(`${base}/api/discoveries?category=NONSENSE`);
  assert.equal(res.status, 400);
});

test('the public API exposes no write path for discoveries (§89)', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
    const res = await fetch(`${base}/api/discoveries`, { method });
    assert.notEqual(res.status, 200, `${method} should not succeed`);
  }
});
