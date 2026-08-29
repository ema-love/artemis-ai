/**
 * Lagos Field Guide — the browse experience (MP07 §65).
 *
 * Uses the real curated data: the districts that back the map, and the
 * verified field notes. No invented places, no fake hours. Each district
 * carries its real (approximate) coordinates and a provenance line; each field
 * note carries its sources. A district can be saved to the user's collection.
 *
 * The full knowledge base (people, events, institutions, live search, map
 * routing) is MP07's larger scope and deferred — this is the honest, working
 * core built on data that actually exists.
 */

import { qs, qsa, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { DISTRICTS } from '../../../data/districts.js';
import { FIELD_NOTES } from '../../../data/field-notes.js';
import { toast } from '../ui.js';
import { mountGraphics } from '../../../graphics/index.js';
import { ensureStyle } from './style.js';

export async function render(container) {
  ensureStyle('/pages/dashboard/views/field-guide.css');

  container.innerHTML = `
    <header class="fg-head">
      <p class="meta meta--violet"><span class="meta__index">Lagos Field Guide</span><span class="meta__rule" aria-hidden="true"></span></p>
      <h1 class="fg-title">Explore the city through technology, science and history.</h1>
      <p class="fg-sub">Curated, verified where noted. The map drawing is an abstract diagram — coordinates are real, geometry is not to scale.</p>
      <input class="fg-search" type="search" placeholder="Search places and notes…" aria-label="Search the field guide" data-search>
    </header>

    <section class="fg-section">
      <h2 class="fg-section__title">Districts</h2>
      <div class="fg-grid" data-districts>
        ${DISTRICTS.map(districtCard).join('')}
      </div>
    </section>

    <section class="fg-section">
      <h2 class="fg-section__title">Field notes</h2>
      <div class="fg-notes" data-notes>
        ${FIELD_NOTES.map(noteCard).join('')}
      </div>
    </section>`;

  mountGraphics(container);
  wireSave(container);
  wireSearch(container);
}

function districtCard(d) {
  return `
    <article class="disc" data-name="${d.name.toLowerCase()}" data-body="${escapeAttr(d.body.toLowerCase())}">
      <span class="disc__accent" aria-hidden="true"></span>
      <div class="disc__head">
        <span class="disc__cat">${d.tag}</span>
        <button class="disc__save" type="button" aria-label="Save ${d.name}" data-save
          data-ref="${d.id}" data-title="${escapeAttr(d.name)}" data-summary="${escapeAttr(d.body)}">
          <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>
        </button>
      </div>
      <h3 class="disc__name">${d.name}</h3>
      <p class="disc__body">${d.body}</p>
      <p class="disc__coords">${d.coords}</p>
      <p class="disc__source"><span class="disc__verify">Curated</span> · approximate district centre</p>
    </article>`;
}

function noteCard(n) {
  return `
    <article class="fnote" data-name="${n.title.toLowerCase()}" data-body="${escapeAttr(n.observation.toLowerCase())}">
      <p class="fnote__num">Field note ${n.number} · ${n.type}</p>
      <h3 class="fnote__title">${n.title}</h3>
      <p class="fnote__teaser">${n.teaser}</p>
      <details class="fnote__more">
        <summary>Read the note</summary>
        <div class="fnote__content">
          <p class="fnote__label">Observation</p>
          <p>${n.observation}</p>
          ${n.science.map(([k, v]) => `<p class="fnote__label">${k}</p><p>${v}</p>`).join('')}
          <p class="fnote__label">Look closer</p>
          <p>${n.lookCloser}</p>
          <p class="fnote__label">Source</p>
          <p class="fnote__source">${n.sources.map((s) => `${s.label} <span class="fnote__stype">${s.type}</span>`).join(', ')}</p>
        </div>
      </details>
    </article>`;
}

function wireSave(container) {
  qsa('[data-save]', container).forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await api.addSaved({ type: 'district', ref: btn.dataset.ref, title: btn.dataset.title, summary: btn.dataset.summary, meta: {} });
      toast(`Saved ${btn.dataset.title} to your field notes.`);
      btn.classList.add('is-saved');
    } catch { toast('Could not save that just now.', { tone: 'coral' }); }
  }));
}

function wireSearch(container) {
  const input = qs('[data-search]', container);
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    qsa('.disc, .fnote', container).forEach((card) => {
      const match = !q || card.dataset.name.includes(q) || (card.dataset.body ?? '').includes(q);
      card.style.display = match ? '' : 'none';
    });
  });
}

function escapeAttr(s) { return String(s).replace(/"/g, '&quot;'); }
