/**
 * Tools: the registry contract, url_parse correctness, and curated lookup.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toolService, PERMISSION } from '../server/services/toolService.js';
import { parseURL } from '../server/services/tools/urlParse.js';

test('the registry declares every tool with permissions and risk', () => {
  const tools = toolService.list();
  assert.ok(tools.length >= 3);
  for (const tool of tools) {
    assert.ok(tool.name && tool.description);
    assert.ok(Array.isArray(tool.permissions));
    assert.ok(tool.risk);
  }
});

test('url_parse finds the true registrable domain behind a decoy subdomain', () => {
  const r = parseURL('https://secure-yourbank.verify-account.ng/login?ref=sms');
  assert.equal(r.registrableDomain, 'verify-account.ng');
  assert.equal(r.subdomain, 'secure-yourbank');
  assert.equal(r.isHttps, true);
});

test('url_parse handles a multi-part public suffix', () => {
  const r = parseURL('https://portal.gtbank.com.ng/login');
  assert.equal(r.registrableDomain, 'gtbank.com.ng');
  assert.equal(r.subdomain, 'portal');
});

test('url_parse never claims a reputation check', () => {
  const r = parseURL('http://example.com');
  assert.equal(r.reputationChecked, false);
  assert.match(r.note, /no reputation|no live scan/i);
});

test('url_parse rejects nonsense without throwing', () => {
  assert.equal(parseURL('not a url at all with spaces').valid, false);
});

test('a grounding tool cannot be run as a prefetch tool', async () => {
  const out = await toolService.run('web_search', { message: 'x' });
  assert.equal(out.ok, false);
});

test('lagos_discovery returns curated data with provenance and sources', async () => {
  const out = await toolService.run('lagos_discovery', { message: 'tell me about Yaba' });
  assert.equal(out.ok, true);
  assert.ok(out.result.length >= 1);
  // Every returned record carries an honest verification status, a currency
  // caveat and at least one source — so Artemis can cite, not invent.
  const first = out.result[0];
  assert.match(first.verificationStatus, /VERIFIED|PARTIALLY_VERIFIED|NEEDS_REVIEW/);
  assert.ok(first.currency);
  assert.ok(Array.isArray(first.sources) && first.sources.length >= 1);
});
