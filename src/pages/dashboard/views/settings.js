/**
 * Settings (MP06 §48–50). Real preferences via GET/PATCH /api/settings.
 *
 * Experience (response style, reduced motion), a transparent note on what
 * Artemis remembers, and account controls. Privacy controls that need
 * persistence that does not exist yet (clear history, delete account) are shown
 * honestly as not-yet-available rather than as dead buttons that pretend.
 */

import { qs, qsa } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { getState, update } from '../../../js/state.js';
import { auth } from '../../../js/auth.js';
import { viewHeader, loading, toast } from '../ui.js';

const STYLES = [['quick', 'Quick'], ['proper', 'Properly'], ['examples', 'Examples'], ['explore', 'Let me explore']];

export async function render(container) {
  container.innerHTML = viewHeader({ eyebrow: 'Account', title: 'Settings' }) + `<div data-body>${loading('Loading settings…')}</div>`;

  let settings;
  try { ({ settings } = await api.getSettings()); }
  catch { qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load your settings just now.</p>'; return; }

  const body = qs('[data-body]', container);
  body.innerHTML = `
    <div class="set">
      <section class="set__group">
        <h2 class="set__title">Experience</h2>

        <div class="set__row">
          <div><p class="set__label">Response style</p><p class="set__note">How much detail Artemis gives by default.</p></div>
          <div class="set__choices" role="radiogroup" aria-label="Response style">
            ${STYLES.map(([k, l]) => `<button class="set__chip" type="button" role="radio" aria-checked="${settings.responseStyle === k}" data-style="${k}">${l}</button>`).join('')}
          </div>
        </div>

        <div class="set__row">
          <div><p class="set__label">Reduced motion</p><p class="set__note">Also follows your system setting.</p></div>
          <button class="set__toggle" type="button" role="switch" aria-checked="${settings.reducedMotion}" data-toggle="reducedMotion"><span></span></button>
        </div>
      </section>

      <section class="set__group">
        <h2 class="set__title">Memory</h2>
        <p class="set__memory">Artemis remembers only your account preferences — your learning style and interests — so it can tailor how it explains things. It does not build a hidden profile. Your conversations stay in your account and are yours to delete.</p>
      </section>

      <section class="set__group">
        <h2 class="set__title">Privacy &amp; data</h2>
        <p class="set__note" style="margin-bottom:var(--space-4)">Deleting individual conversations is on the Conversations page. Clearing everything at once and deleting your account need durable storage, which arrives in a later phase — they’re not wired up yet, so they’re not shown as buttons that do nothing.</p>
      </section>

      <section class="set__group">
        <h2 class="set__title">Account</h2>
        <button class="btn btn--secondary" type="button" data-logout-here>Log out</button>
      </section>
    </div>`;

  // Response style
  qsa('[data-style]', body).forEach((chip) => chip.addEventListener('click', async () => {
    const responseStyle = chip.dataset.style;
    qsa('[data-style]', body).forEach((c) => c.setAttribute('aria-checked', String(c.dataset.style === responseStyle)));
    await save({ responseStyle }, body);
  }));

  // Reduced motion toggle
  const toggle = qs('[data-toggle="reducedMotion"]', body);
  toggle.addEventListener('click', async () => {
    const next = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(next));
    await save({ reducedMotion: next }, body);
  });

  qs('[data-logout-here]', body).addEventListener('click', async () => {
    await auth.logout();
    window.location.assign('/');
  });
}

async function save(patch, body) {
  try {
    const { settings } = await api.patchSettings(patch);
    update({ user: { ...getState().user, preferences: settings } });
    toast('Saved.');
  } catch { toast('Couldn’t save that just now.', { tone: 'coral' }); }
}
