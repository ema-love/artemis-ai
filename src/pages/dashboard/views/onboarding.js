/**
 * Onboarding — three short steps (MP06 §10–14). Skippable, never blocking.
 *
 * Step 1: what brings you here (multi-select interests).
 * Step 2: how you like to learn (response style).
 * Step 3: confirm your name.
 *
 * Answers are stored as account preferences via PATCH /api/settings, and
 * `onboarded: true` is set on completion or skip so a returning user goes
 * straight to the Command Centre. Nothing here is a corporate survey — it is
 * short, and skipping is one click away at every step.
 */

import { qs, qsa } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { getState, update } from '../../../js/state.js';
import { navigate } from '../../../js/router.js';
import { mountGraphics } from '../../../graphics/index.js';
import { ensureStyle } from './style.js';

const INTERESTS = [
  ['safety', 'Stay safer online'],
  ['cyber', 'Learn cybersecurity'],
  ['lagos', 'Explore Lagos'],
  ['science', 'Discover Nigerian science'],
  ['technology', 'Explore technology'],
  ['everything', 'A little of everything'],
];

const STYLES = [
  ['quick', 'Give me the quick version'],
  ['proper', 'Explain it properly'],
  ['examples', 'Show me examples'],
  ['explore', 'Let me explore'],
];

const state = { step: 1, interests: new Set(), responseStyle: null };

export async function render(container) {
  ensureStyle('/pages/dashboard/views/onboarding.css');
  state.step = 1; state.interests.clear(); state.responseStyle = null;
  paint(container);
}

function paint(container) {
  const name = (getState().user?.name ?? '').split(/\s+/)[0] || 'explorer';
  container.innerHTML = `
    <section class="onb">
      <div class="onb__card">
        <div class="onb__progress" aria-hidden="true">
          ${[1, 2, 3].map((n) => `<span class="onb__tick ${n <= state.step ? 'is-on' : ''}"></span>`).join('')}
        </div>
        <div class="onb__body" data-onb-body></div>
        <div class="onb__foot">
          <button class="btn btn--ghost" type="button" data-skip>Skip for now</button>
          <button class="btn btn--primary" type="button" data-next>${state.step === 3 ? 'Enter Artemis' : 'Continue'}</button>
        </div>
      </div>
      <aside class="onb__world textured" aria-hidden="true">
        <span class="onb__world-mark" data-graphic="mark-full"></span>
      </aside>
    </section>`;

  renderStep(container, name);
  mountGraphics(container);

  qs('[data-skip]', container).addEventListener('click', () => finish(true));
  qs('[data-next]', container).addEventListener('click', () => advance(container, name));
}

function renderStep(container, name) {
  const body = qs('[data-onb-body]', container);
  if (state.step === 1) {
    body.innerHTML = `
      <p class="onb__eyebrow">Step 1 of 3</p>
      <h1 class="onb__q">What brings you to Artemis?</h1>
      <p class="onb__hint">Pick as many as you like.</p>
      <div class="onb__options" role="group" aria-label="Interests">
        ${INTERESTS.map(([k, l]) => `<button class="onb__opt" type="button" role="checkbox" aria-checked="${state.interests.has(k)}" data-interest="${k}">${l}</button>`).join('')}
      </div>`;
    qsa('[data-interest]', body).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.interest;
      if (state.interests.has(k)) state.interests.delete(k); else state.interests.add(k);
      b.setAttribute('aria-checked', String(state.interests.has(k)));
    }));
  } else if (state.step === 2) {
    body.innerHTML = `
      <p class="onb__eyebrow">Step 2 of 3</p>
      <h1 class="onb__q">How do you like to learn?</h1>
      <p class="onb__hint">This shapes how Artemis explains things. You can change it later.</p>
      <div class="onb__options" role="radiogroup" aria-label="Learning style">
        ${STYLES.map(([k, l]) => `<button class="onb__opt" type="button" role="radio" aria-checked="${state.responseStyle === k}" data-style="${k}">${l}</button>`).join('')}
      </div>`;
    qsa('[data-style]', body).forEach((b) => b.addEventListener('click', () => {
      state.responseStyle = b.dataset.style;
      qsa('[data-style]', body).forEach((x) => x.setAttribute('aria-checked', String(x.dataset.style === state.responseStyle)));
    }));
  } else {
    body.innerHTML = `
      <p class="onb__eyebrow">Step 3 of 3</p>
      <h1 class="onb__q">What should Artemis call you?</h1>
      <div class="field" data-field style="margin-top:var(--space-4)">
        <label class="field__label" for="onb-name">Your name</label>
        <div class="field__control"><input class="field__input" id="onb-name" type="text" value="${escapeAttr(getState().user?.name ?? '')}" autocomplete="name"></div>
      </div>
      <p class="onb__hint" style="margin-top:var(--space-4)">Good. Let’s explore.</p>`;
  }
}

async function advance(container, name) {
  if (state.step < 3) { state.step += 1; paint(container); return; }
  // Final step: capture the name if changed, then finish.
  const nameInput = qs('#onb-name', container);
  const newName = nameInput?.value.trim();
  if (newName && newName !== getState().user?.name) {
    try { const { profile } = await api.patchProfile({ name: newName }); update({ user: { ...getState().user, name: profile.name } }); } catch { /* non-fatal */ }
  }
  finish(false);
}

async function finish(skipped) {
  try {
    const { settings } = await api.patchSettings({
      onboarded: true,
      interests: [...state.interests],
      responseStyle: state.responseStyle,
    });
    update({ user: { ...getState().user, preferences: settings } });
  } catch { /* onboarding must never block entry (MP06 §14) */ }
  navigate('/dashboard');
}

function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }
