/**
 * Agent system: the public/private boundary, validation, and instruction
 * composition. These run without a Gemini key.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getPublicAgents, getAgent, isValidAgent, DEFAULT_AGENT,
} from '../server/agents/index.js';

test('exposes exactly the three agents', () => {
  const ids = getPublicAgents().map((a) => a.id);
  assert.deepEqual(ids.sort(), ['cyber-sentinel', 'digital-safety', 'lagos-field-guide']);
});

test('public metadata never includes the system instruction', () => {
  for (const agent of getPublicAgents()) {
    assert.ok(!('systemInstruction' in agent), `${agent.id} leaked its instruction`);
    // A cheap canary: no fragment of the private text should be reachable.
    assert.ok(!JSON.stringify(agent).includes('BOUNDARIES'));
  }
});

test('every public agent carries what the UI needs to theme itself', () => {
  for (const agent of getPublicAgents()) {
    for (const key of ['id', 'name', 'theme', 'icon', 'suggestedPrompts']) {
      assert.ok(agent[key], `${agent.id} missing ${key}`);
    }
    assert.ok(Array.isArray(agent.suggestedPrompts) && agent.suggestedPrompts.length > 0);
  }
});

test('the full instruction layers shared voice, shared safety, then domain', () => {
  const agent = getAgent('cyber-sentinel');
  const voiceAt  = agent.systemInstruction.indexOf('VOICE');
  const safetyAt = agent.systemInstruction.indexOf('BOUNDARIES');
  const domainAt = agent.systemInstruction.indexOf('CYBER SENTINEL');
  assert.ok(voiceAt >= 0 && safetyAt > voiceAt && domainAt > safetyAt,
    'order must be persona -> safety -> domain');
});

test('each agent gets its own domain instruction', () => {
  assert.match(getAgent('digital-safety').systemInstruction, /DIGITAL SAFETY/);
  assert.match(getAgent('lagos-field-guide').systemInstruction, /LAGOS FIELD GUIDE/);
});

test('unknown agent slugs are rejected, not coerced', () => {
  assert.equal(isValidAgent('cyber-sentinel'), true);
  assert.equal(isValidAgent('../../etc/passwd'), false);
  assert.equal(isValidAgent(''), false);
  assert.equal(getAgent('nonexistent'), null);
});

test('the default agent is real', () => {
  assert.ok(isValidAgent(DEFAULT_AGENT));
});
