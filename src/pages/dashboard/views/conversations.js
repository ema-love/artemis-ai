/**
 * Conversations — the user's history (MP06 §31–33).
 *
 * Real data from GET /api/conversations, scoped server-side to the signed-in
 * user. Titles come from the first message (the store generates them). Search
 * filters title, preview and agent client-side. Delete confirms first (MP06 §67).
 */

import { qs, qsa, el } from '../../../js/dom.js';
import { api } from '../../../js/api.js';
import { getAgentSync } from '../../../data/agents.js';
import { navigate } from '../../../js/router.js';
import { viewHeader, emptyState, loading, toast } from '../ui.js';
import { formatDate } from './format.js';
import { mountGraphics } from '../../../graphics/index.js';

export async function render(container) {
  container.innerHTML = viewHeader({ eyebrow: 'Your space', title: 'Conversations',
    aside: 'Everything you and Artemis have worked through.' }) + `<div data-body>${loading('Loading conversations…')}</div>`;

  let conversations = [];
  try { ({ conversations } = await api.listConversations()); }
  catch { qs('[data-body]', container).innerHTML = '<p class="v-error">Couldn’t load your conversations just now.</p>'; return; }

  const body = qs('[data-body]', container);
  if (conversations.length === 0) {
    body.innerHTML = emptyState({
      title: 'Nothing here yet',
      body: 'Your first question is one message away. Ask Artemis something and it’ll show up here.',
      actionLabel: 'Ask Artemis', actionHref: '/dashboard/chat',
    });
    mountGraphics(body);
    return;
  }

  body.innerHTML = `
    <div class="conv-search">
      <input class="conv-search__input" type="search" placeholder="Search your conversations…" aria-label="Search conversations" data-search>
    </div>
    <div class="list" data-list></div>`;

  const list = qs('[data-list]', body);
  const draw = (items) => {
    if (items.length === 0) { list.innerHTML = '<p class="v-loading mono" style="padding:var(--space-6) 0">No matches.</p>'; return; }
    list.innerHTML = '';
    items.forEach((c) => list.append(row(c, container)));
  };
  draw(conversations);

  qs('[data-search]', body).addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    draw(conversations.filter((c) =>
      (c.title ?? '').toLowerCase().includes(q)
      || (c.preview ?? '').toLowerCase().includes(q)
      || getAgentSync(c.agent).name.toLowerCase().includes(q)));
  });
}

function row(c, container) {
  const agent = getAgentSync(c.agent);
  const node = el('article', { class: 'list-row' });
  node.innerHTML = `
    <h2 class="list-row__title"><a href="/dashboard/chat?c=${encodeURIComponent(c.id)}">${escapeHTML(c.title ?? 'Untitled conversation')}</a></h2>
    <p class="list-row__meta">${agent.name} · ${formatDate(c.updatedAt)}</p>
    <div class="list-row__actions">
      <button class="icon-btn" type="button" aria-label="Delete conversation" data-del>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>
      </button>
    </div>`;
  qs('a', node).addEventListener('click', (e) => { e.preventDefault(); navigate(`/dashboard/chat?c=${encodeURIComponent(c.id)}`); });
  qs('[data-del]', node).addEventListener('click', async () => {
    if (!confirm(`Delete “${c.title ?? 'this conversation'}”? This can’t be undone.`)) return;
    try { await api.deleteConversation(c.id); node.remove(); toast('Conversation deleted.'); }
    catch { toast('Couldn’t delete that just now.', { tone: 'coral' }); }
  });
  return node;
}

function escapeHTML(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
