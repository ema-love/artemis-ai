/**
 * Command Centre — the authenticated home.
 *
 * One dominant action (Ask Artemis), everything else supporting it (MP06 §74).
 * The greeting is dynamic; the lenses switch context; the field note and
 * security prompt are real, and empty states are honest — no fabricated
 * activity for a new user (MP06 §52, §79).
 */

import { qs, qsa } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { getState } from '../../../js/state.js';
import { loadAgents, getAgentSync, accentFor } from '../../../data/agents.js';
import { mountGraphics } from '../../../graphics/index.js';
import { navigate } from '../../../js/router.js';
import { greeting } from '../ui.js';
import { ensureStyle } from './style.js';
import { FEATURED_NOTE } from '../../../data/field-notes.js';

export async function render(container) {
  ensureStyle('/pages/dashboard/views/command-centre.css');
  const user = getState().user ?? {};
  const agents = await loadAgents();
  const lenses = agents.filter((a) => a.id !== 'auto');

  container.innerHTML = `
    <section class="cc">
      <header class="cc__greeting">
        <p class="meta"><span class="meta__index">Command Centre</span>
          <span class="meta__rule" aria-hidden="true"></span></p>
        <h1 class="cc__hello">${greeting(user.name)}</h1>
        <p class="cc__sub">What are we curious about?</p>
      </header>

      <!-- The one dominant action -->
      <form class="ask" data-ask>
        <div class="ask__box">
          <span class="ask__mark" data-graphic="mark-compact" aria-hidden="true"></span>
          <input class="ask__input" data-ask-input type="text" autocomplete="off"
            placeholder="Ask Artemis anything…" aria-label="Ask Artemis">
          <button class="ask__go btn btn--primary btn--sm" type="submit">Ask</button>
        </div>
        <div class="ask__suggestions" data-suggestions></div>
      </form>

      <div class="cc__grid">
        <!-- Lenses -->
        <section class="cc__panel">
          <h2 class="cc__panel-title">Your lenses</h2>
          <div class="lenses">
            ${lenses.map((a) => `
              <a class="lens" href="/dashboard/${lensPath(a.id)}" style="--accent:${accentFor(a)}">
                <span class="lens__dot" aria-hidden="true"></span>
                <span class="lens__name">${a.name}</span>
                <span class="lens__tag">${a.tagline ?? ''}</span>
              </a>`).join('')}
          </div>
        </section>

        <!-- Security prompt (real link to the check) -->
        <section class="cc__panel">
          <h2 class="cc__panel-title">Your security</h2>
          <a class="cc__security" href="/dashboard/security">
            <span class="cc__security-body">Run a two-minute safety check. It’s a self-assessment, not a device scan.</span>
            <span class="btn btn--ghost">Run check
              <svg class="icon icon--sm btn__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
          </a>
        </section>
      </div>

      <!-- Today's field note (real content) -->
      <section class="cc__note">
        <div class="cc__note-head">
          <p class="mono mono--violet">Today’s field note</p>
        </div>
        <a class="fieldnote-card" href="/dashboard/field-guide">
          <p class="fieldnote-card__kicker">${FEATURED_NOTE.kicker}</p>
          <h3 class="fieldnote-card__q">${FEATURED_NOTE.title}</h3>
          <p class="fieldnote-card__a">${FEATURED_NOTE.teaser}</p>
          <span class="btn btn--ghost" style="--accent:var(--color-violet)">Open field note
            <svg class="icon icon--sm btn__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>
      </section>
    </section>`;

  mountGraphics(container);
  wireAsk(container);
  loadSuggestions(container);
}

function lensPath(id) {
  return { 'cyber-sentinel': 'cyber', 'digital-safety': 'safety', 'lagos-field-guide': 'field-guide' }[id] ?? 'chat';
}

function wireAsk(container) {
  const form = qs('[data-ask]', container);
  const input = qs('[data-ask-input]', container);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    // Hand the question to the chat view via the query string; Artemis routes it.
    navigate(`/dashboard/chat?q=${encodeURIComponent(q)}`);
  });
}

function loadSuggestions(container) {
  // Rotate a small mixed set (MP06 §21) — 3–5, drawn from each lens.
  const picks = [
    'Why does Lagos flood so easily?',
    'Is this message a scam?',
    'What is interesting about Yaba?',
    'How do I make my accounts safer?',
  ];
  const host = qs('[data-suggestions]', container);
  host.innerHTML = picks.map((p) => `<button class="ask__chip" type="button" data-chip>${p}</button>`).join('');
  qsa('[data-chip]', host).forEach((chip) => chip.addEventListener('click', () => {
    navigate(`/dashboard/chat?q=${encodeURIComponent(chip.textContent)}`);
  }));
}
