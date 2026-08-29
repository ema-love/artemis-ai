/**
 * Saved — the user's personal collection (MP06 §34–35).
 * Real data from GET /api/saved, scoped to the user. Unsave removes immediately.
 */

import { qs, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { viewHeader, emptyState, loading, toast } from '../ui.js';
import { formatDate } from './format.js';
import { mountGraphics } from '../../../graphics/index.js';

export async function render(container) {
  container.innerHTML = viewHeader({ eyebrow: 'Your space', title: 'Saved',
    aside: 'Your curiosity, organized.' }) + `<div data-body>${loading('Loading your collection…')}</div>`;

  let saved = [];
  try { ({ saved } = await api.listSaved()); }
  catch { qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load your saved items just now.</p>'; return; }

  const body = qs('[data-body]', container);
  if (saved.length === 0) {
    body.innerHTML = emptyState({
      title: 'Your field notes are waiting',
      body: 'Nothing saved yet — that’s easily fixable. Save an answer or a field note and it lands here.',
      actionLabel: 'Open Field Guide', actionHref: '/dashboard/field-guide',
    });
    mountGraphics(body);
    return;
  }

  const list = el('div', { class: 'list' });
  saved.forEach((item) => list.append(row(item)));
  body.innerHTML = '';
  body.append(list);
}

function row(item) {
  const node = el('article', { class: 'list-row' });
  node.innerHTML = `
    <div>
      <h2 class="list-row__title">${escapeHTML(item.title)}</h2>
      ${item.summary ? `<p class="prose small" style="margin-top:var(--space-2);max-width:60ch">${escapeHTML(item.summary)}</p>` : ''}
    </div>
    <p class="list-row__meta">${escapeHTML(item.type)} · ${formatDate(item.savedAt)}</p>
    <div class="list-row__actions">
      <button class="icon-btn" type="button" aria-label="Remove from saved" data-del>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>`;
  qs('[data-del]', node).addEventListener('click', async () => {
    try { await api.removeSaved(item.id); node.remove(); toast('Removed from saved.'); }
    catch { toast('Couldn’t remove that just now.', { tone: 'coral' }); }
  });
  return node;
}

function escapeHTML(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
