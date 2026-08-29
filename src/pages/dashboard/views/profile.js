/**
 * Profile (MP06 §47). Real data from GET /api/profile: name, email, learning
 * preference, interests, and real counts (conversations, saved). Name is
 * editable via PATCH /api/profile. No sensitive internal fields are shown.
 */

import { qs, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { getState, update } from '../../../js/state.js';
import { viewHeader, loading, toast } from '../ui.js';

const STYLE_LABELS = { quick: 'The quick version', proper: 'Explained properly', examples: 'With examples', explore: 'Let me explore' };
const INTEREST_LABELS = { safety: 'Online safety', cyber: 'Cybersecurity', lagos: 'Lagos', science: 'Nigerian science', technology: 'Technology', everything: 'A bit of everything' };

export async function render(container) {
  container.innerHTML = viewHeader({ eyebrow: 'Account', title: 'Profile' }) + `<div data-body>${loading('Loading your profile…')}</div>`;

  let profile;
  try { ({ profile } = await api.getProfile()); }
  catch { qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load your profile just now.</p>'; return; }

  const prefs = profile.preferences ?? {};
  const body = qs('[data-body]', container);
  body.innerHTML = `
    <div class="prof">
      <form class="prof__form field" data-form>
        <label class="field__label" for="prof-name">Display name</label>
        <div class="field__control" style="display:flex;gap:var(--space-3)">
          <input class="field__input" id="prof-name" type="text" value="${escapeAttr(profile.name)}" autocomplete="name">
          <button class="btn btn--secondary btn--sm" type="submit">Save</button>
        </div>
        <p class="field__error" data-err aria-live="polite"></p>
      </form>

      <dl class="prof__facts">
        <div><dt>Email</dt><dd>${escapeHTML(profile.email)}</dd></div>
        <div><dt>Learning style</dt><dd>${STYLE_LABELS[prefs.responseStyle] ?? 'Not set'}</dd></div>
        <div><dt>Interests</dt><dd>${(prefs.interests ?? []).map((i) => INTEREST_LABELS[i] ?? i).join(', ') || 'None yet'}</dd></div>
        <div><dt>Conversations</dt><dd>${profile.counts.conversations}</dd></div>
        <div><dt>Saved</dt><dd>${profile.counts.saved}</dd></div>
      </dl>
    </div>`;

  qs('[data-form]', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = qs('#prof-name', body).value.trim();
    const err = qs('[data-err]', body);
    if (!name) { err.textContent = 'Name cannot be empty.'; return; }
    try {
      const { profile: updated } = await api.patchProfile({ name });
      update({ user: { ...getState().user, name: updated.name } });
      toast('Profile updated.');
    } catch { err.textContent = 'Couldn’t save that just now.'; }
  });
}

function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }
function escapeHTML(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
