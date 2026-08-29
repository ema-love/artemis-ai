/**
 * Lagos Field Guide — the browse experience (MP07 §65), now on the real API.
 *
 * Reads /api/discoveries, /api/field-notes and /api/categories. Every card
 * carries its verification status and, on expand, its sources, the "why it
 * matters", the related discoveries (the knowledge-graph edges), and the
 * currency caveat. Search calls /api/discoveries/search and shows an HONEST
 * empty state when nothing matches — it never invents a place (§74, §81).
 *
 * The dataset's disclaimer is shown once at the top: this is curated, stable
 * knowledge, and current details need a live check. A discovery can be saved to
 * the user's collection.
 */

import { qs, qsa, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { toast } from '../ui.js';
import { mountGraphics } from '../../../graphics/index.js';
import { ensureStyle } from './style.js';

const CATEGORY_LABEL = {
  TECH_HUB: 'Tech hub', SCIENCE: 'Science', ENGINEERING: 'Engineering',
  LANDMARK: 'Landmark', MUSEUM: 'Museum', UNIVERSITY: 'Education',
  RESEARCH: 'Research', INNOVATION: 'Innovation', NATURE: 'Nature',
  ARCHITECTURE: 'Architecture', HISTORY: 'History', CULTURE: 'Culture',
  CONCEPT: 'Concept',
};

const VERIFY_LABEL = {
  VERIFIED: 'Verified', PARTIALLY_VERIFIED: 'Partly verified',
  NEEDS_REVIEW: 'Needs review', ARCHIVED: 'Archived',
};

let state = { category: null, discoveries: [], notes: [], disclaimer: '' };

export async function render(container) {
  ensureStyle('/pages/dashboard/views/field-guide.css');

  container.innerHTML = `
    <header class="fg-head">
      <p class="meta meta--violet"><span class="meta__index">Lagos Field Guide</span><span class="meta__rule" aria-hidden="true"></span></p>
      <h1 class="fg-title">A way of seeing the city — through technology, science and history.</h1>
      <input class="fg-search" type="search" placeholder="Search places, institutions, ideas…" aria-label="Search the field guide" data-search>
      <p class="fg-disclaimer" data-disclaimer></p>
    </header>
    <div class="fg-filters" data-filters></div>
    <div data-body><p class="v-loading mono"><span class="v-loading__dots" aria-hidden="true"><span></span><span></span><span></span></span>Loading the field guide…</p></div>
    <section class="fg-section" data-notes-section hidden>
      <h2 class="fg-section__title">Field notes</h2>
      <div class="fg-notes" data-notes></div>
    </section>`;

  try {
    const [{ discoveries, categories, disclaimer }, { fieldNotes }] = await Promise.all([
      api.getDiscoveries(), api.getFieldNotes(),
    ]);
    state = { category: null, discoveries, notes: fieldNotes, disclaimer, categories };
  } catch {
    qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load the field guide just now.</p>';
    return;
  }

  qs('[data-disclaimer]', container).textContent = state.disclaimer;
  renderFilters(container);
  renderDiscoveries(container, state.discoveries);
  renderNotes(container);
  wireSearch(container);
}

function renderFilters(container) {
  const host = qs('[data-filters]', container);
  const cats = state.categories ?? [];
  host.innerHTML = [
    `<button class="fg-filter is-active" type="button" data-cat="">All</button>`,
    ...cats.map((c) => `<button class="fg-filter" type="button" data-cat="${c}">${CATEGORY_LABEL[c] ?? c}</button>`),
  ].join('');
  qsa('[data-cat]', host).forEach((btn) => btn.addEventListener('click', async () => {
    qsa('[data-cat]', host).forEach((b) => b.classList.toggle('is-active', b === btn));
    const category = btn.dataset.cat || null;
    const { discoveries } = await api.getDiscoveries({ category });
    renderDiscoveries(container, discoveries);
  }));
}

function renderDiscoveries(container, discoveries) {
  const body = qs('[data-body]', container);
  if (discoveries.length === 0) {
    body.innerHTML = `<div class="empty"><h2 class="empty__title">Nothing here yet</h2><p class="empty__body">No discoveries in this category yet.</p></div>`;
    return;
  }
  body.innerHTML = `<div class="fg-grid">${discoveries.map(card).join('')}</div>`;
  wireSave(body);
  wireExpand(body);
}

function card(d) {
  const v = d.verificationStatus;
  return `
    <article class="disc" data-slug="${d.slug}">
      <span class="disc__accent" aria-hidden="true"></span>
      <div class="disc__head">
        <span class="disc__cat">${CATEGORY_LABEL[d.category] ?? d.category}</span>
        <button class="disc__save" type="button" aria-label="Save ${escapeAttr(d.name)}" data-save
          data-ref="${d.id}" data-title="${escapeAttr(d.name)}" data-summary="${escapeAttr(d.description)}">
          <svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>
        </button>
      </div>
      <h3 class="disc__name">${escapeHTML(d.name)}</h3>
      <p class="disc__body">${escapeHTML(d.description)}</p>
      <div class="disc__foot">
        <span class="verify verify--${v.toLowerCase()}" title="${escapeAttr(d.currency ?? '')}">${VERIFY_LABEL[v] ?? v}</span>
        ${d.location?.area ? `<span class="disc__loc">${escapeHTML(d.location.area)}</span>` : ''}
      </div>
      <button class="disc__expand" type="button" data-expand>Explore <span aria-hidden="true">→</span></button>
      <div class="disc__detail" data-detail hidden></div>
    </article>`;
}

function wireExpand(scope) {
  qsa('[data-expand]', scope).forEach((btn) => btn.addEventListener('click', async () => {
    const article = btn.closest('.disc');
    const detail = qs('[data-detail]', article);
    if (!detail.hidden) { detail.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    if (!detail.dataset.loaded) {
      detail.innerHTML = '<p class="v-loading mono">Loading…</p>';
      detail.hidden = false;
      try {
        const { discovery, related } = await api.getDiscovery(article.dataset.slug);
        detail.innerHTML = detailHTML(discovery, related);
        detail.dataset.loaded = 'true';
      } catch { detail.innerHTML = '<p class="v-error">Couldn’t load details.</p>'; }
    } else {
      detail.hidden = false;
    }
    btn.setAttribute('aria-expanded', 'true');
  }));
}

function detailHTML(d, related) {
  return `
    ${d.longDescription ? `<p class="disc__long">${escapeHTML(d.longDescription)}</p>` : ''}
    ${d.whyItMatters ? `<div class="disc__block"><p class="disc__block-label">Why it matters</p><p>${escapeHTML(d.whyItMatters)}</p></div>` : ''}
    ${d.currency ? `<div class="disc__block"><p class="disc__block-label">Currency</p><p class="disc__currency">${escapeHTML(d.currency)}</p></div>` : ''}
    <div class="disc__block">
      <p class="disc__block-label">Source${d.sources.length > 1 ? 's' : ''}</p>
      <ul class="disc__sources">
        ${d.sources.map((s) => `<li>${s.url ? `<a href="${escapeAttr(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.title)}</a>` : escapeHTML(s.title)} <span class="disc__stype">${s.type}</span></li>`).join('')}
      </ul>
    </div>
    ${related?.length ? `<div class="disc__block"><p class="disc__block-label">Related</p><div class="disc__related">${related.map((r) => `<span class="disc__rel">${escapeHTML(r.name)}</span>`).join('')}</div></div>` : ''}`;
}

function renderNotes(container) {
  const section = qs('[data-notes-section]', container);
  const host = qs('[data-notes]', container);
  if (!state.notes.length) { section.hidden = true; return; }
  section.hidden = false;
  host.innerHTML = state.notes.map((n) => `
    <article class="fnote">
      <p class="fnote__num">Field note ${n.number} · ${n.type}</p>
      <h3 class="fnote__title">${escapeHTML(n.title)}</h3>
      <p class="fnote__teaser">${escapeHTML(n.summary)}</p>
      <p class="fnote__source">${n.sources.map((s) => `${escapeHTML(s.title)} <span class="fnote__stype">${s.type}</span>`).join(', ')}</p>
    </article>`).join('');
}

function wireSearch(container) {
  const input = qs('[data-search]', container);
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim();
      if (!q) { renderDiscoveries(container, state.discoveries); return; }
      try {
        const { results, empty } = await api.searchDiscoveries(q);
        const body = qs('[data-body]', container);
        if (empty) {
          body.innerHTML = `<div class="empty"><h2 class="empty__title">Nothing matched</h2>
            <p class="empty__body">I don’t have anything on file for “${escapeHTML(q)}”. Rather than invent a place, I’d rather tell you that plainly. Try a broader term — technology, science, engineering.</p></div>`;
        } else {
          renderDiscoveries(container, results);
        }
      } catch { /* keep the current list on a failed search */ }
    }, 220);
  });
}

function wireSave(scope) {
  qsa('[data-save]', scope).forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await api.addSaved({ type: 'discovery', ref: btn.dataset.ref, title: btn.dataset.title, summary: btn.dataset.summary, meta: {} });
      toast(`Saved ${btn.dataset.title} to your field notes.`);
      btn.classList.add('is-saved');
    } catch { toast('Could not save that just now.', { tone: 'coral' }); }
  }));
}

function escapeAttr(s) { return String(s ?? '').replace(/"/g, '&quot;'); }
function escapeHTML(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
