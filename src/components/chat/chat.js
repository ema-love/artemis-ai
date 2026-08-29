/**
 * Chat component — the message stream and composer.
 *
 * Owns one conversation's UI: rendering messages, the composer, the thinking
 * state, errors, and the round trip to /api/chat through the API client. It
 * never calls fetch itself and never knows Gemini exists — it asks the auth-
 * scoped api.chat and renders whatever comes back.
 *
 * The state machine is modelled explicitly (idle → sending → thinking →
 * complete | error) so the transport can later stream without the UI changing
 * shape (MP06 §30). Today the backend returns whole responses; the "thinking"
 * state stands in for the stream.
 *
 * Model output is rendered through the safe markdown renderer — never raw
 * innerHTML — because a reply is untrusted content.
 */

import { el, qs } from '../../js/dom.js';
import { api, ApiError } from '../../js/api.js';
import { getState, update } from '../../js/state.js';
import { getAgentSync, accentFor } from '../../data/agents.js';
import { renderMarkdown } from './markdown.js';
import { formatTime } from '../../js/utils.js';
import { toast } from '../../pages/dashboard/ui.js';

const ICONS = {
  send: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 8 6 8-16-8z"/></svg>',
  save: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>',
};

/**
 * Mount the chat into `host`.
 * @param {{agentId?: string, conversationId?: string, seed?: string}} options
 */
export function mountChat(host, { agentId = 'auto', conversationId = null, seed = null } = {}) {
  update({ currentAgent: agentId, conversationId, conversation: [] });

  host.innerHTML = shell(agentId);
  const stream = qs('[data-stream]', host);
  const input = qs('[data-input]', host);
  const sendBtn = qs('[data-send]', host);

  renderEmpty(stream, agentId);
  autosize(input);
  wireComposer({ host, stream, input, sendBtn });

  // A seed prompt (from a suggestion click elsewhere) sends immediately.
  if (seed) { input.value = seed; send({ host, stream, input, sendBtn }); }

  input.focus();
}

/**
 * Mount an existing conversation, replaying its stored messages, then continue
 * it live. Same composer and pipeline — only the seed differs.
 */
export function mountExistingConversation(host, conversation) {
  const agentId = conversation.agent ?? 'auto';
  update({ currentAgent: agentId, conversationId: conversation.id, conversation: [] });

  host.innerHTML = shell(agentId);
  const stream = qs('[data-stream]', host);
  const input = qs('[data-input]', host);
  const sendBtn = qs('[data-send]', host);

  autosize(input);
  wireComposer({ host, stream, input, sendBtn });

  const messages = conversation.messages ?? [];
  if (messages.length === 0) {
    renderEmpty(stream, agentId);
  } else {
    for (const m of messages) {
      appendMessage(stream, {
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
        meta: m.metadata,
        agent: m.metadata?.agent ?? agentId,
      });
    }
    update({ conversation: messages.map((m) => ({ role: m.role, content: m.content })) });
  }
  input.focus();
}

function shell(agentId) {
  const agent = getAgentSync(agentId);
  return `
    <section class="chat" style="--accent:${accentFor(agent)}">
      <header class="chat__header">
        <div class="chat__agent">
          <span class="chat__agent-dot" aria-hidden="true"></span>
          <div>
            <p class="chat__agent-name" data-agent-name>${agent.name}</p>
            <p class="chat__agent-tagline" data-agent-tagline>${agent.tagline ?? ''}</p>
          </div>
        </div>
      </header>
      <div class="chat__stream" data-stream></div>
      <form class="composer" data-composer>
        <div class="composer__box">
          <textarea class="composer__input" data-input rows="1"
            placeholder="Ask Artemis…" aria-label="Ask Artemis"></textarea>
          <button class="composer__send" type="submit" data-send disabled aria-label="Send">${ICONS.send}</button>
        </div>
        <p class="composer__hint"><span>Enter to send · Shift+Enter for a new line</span><span data-count></span></p>
      </form>
    </section>`;
}

function renderEmpty(stream, agentId) {
  const agent = getAgentSync(agentId);
  const prompts = (agent.suggestedPrompts ?? []).slice(0, 4);
  stream.innerHTML = `
    <div class="chat__empty">
      <span class="chat__empty-mark" data-graphic="mark-full" aria-hidden="true"></span>
      <h2 class="chat__empty-title">Curiosity is a good place to start.</h2>
      <p class="chat__empty-body">${agent.description ?? 'Ask a question, or pick one of these.'}</p>
      <div class="suggestions">
        ${prompts.map((p) => `<button class="suggestion" type="button" data-suggestion>${p}</button>`).join('')}
      </div>
    </div>`;
  // Mount the decorative mark.
  import('../../graphics/index.js').then((m) => m.mountGraphics(stream));
}

function wireComposer({ host, stream, input, sendBtn }) {
  const form = qs('[data-composer]', host);
  const count = qs('[data-count]', host);

  const sync = () => {
    const len = input.value.trim().length;
    sendBtn.disabled = len === 0 || getState().chatStatus === 'sending' || getState().chatStatus === 'thinking';
    count.textContent = len > 3600 ? `${len} / 4000` : '';
  };

  input.addEventListener('input', () => { autosize(input); sync(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!sendBtn.disabled) send({ host, stream, input, sendBtn }); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!sendBtn.disabled) send({ host, stream, input, sendBtn }); });

  // Suggestion clicks (delegated, since the empty state re-renders).
  stream.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-suggestion]');
    if (chip) { input.value = chip.textContent; autosize(input); sync(); send({ host, stream, input, sendBtn }); }
  });

  sync();
}

async function send({ host, stream, input, sendBtn }) {
  const text = input.value.trim();
  if (!text) return;

  // First message clears the empty state.
  if (getState().conversation.length === 0) stream.innerHTML = '';

  appendMessage(stream, { role: 'user', content: text });
  update({ conversation: [...getState().conversation, { role: 'user', content: text }] });

  input.value = '';
  autosize(input);
  update({ chatStatus: 'thinking' });
  sendBtn.disabled = true;

  const thinking = showThinking(stream);

  try {
    const res = await api.chat({
      message: text,
      agent: getState().currentAgent,
      conversationId: getState().conversationId,
    });
    thinking.remove();
    update({ conversationId: res.conversationId, chatStatus: 'complete',
      conversation: [...getState().conversation, { role: 'assistant', content: res.message, meta: res.metadata, agent: res.agent }] });
    appendMessage(stream, { role: 'assistant', content: res.message, meta: res.metadata, agent: res.agent });
    // If Artemis routed to a different lens, reflect it in the header.
    reflectAgent(host, res.agent);
  } catch (error) {
    thinking.remove();
    update({ chatStatus: 'error' });
    appendError(stream, error, () => { input.value = text; send({ host, stream, input, sendBtn }); });
  } finally {
    scrollToEnd(stream);
    input.focus();
  }
}

function appendMessage(stream, { role, content, meta, agent }) {
  if (role === 'user') {
    stream.append(el('article', { class: 'msg msg--user' }, [
      metaRow(['You', formatTime(Date.now())]),
      bodyNode(content, false),
    ]));
    scrollToEnd(stream);
    return;
  }

  const agentMeta = getAgentSync(agent ?? 'auto');
  const node = el('article', { class: 'msg msg--artemis', '--accent': accentFor(agentMeta) });
  node.append(
    metaRow([{ text: 'Artemis', cls: '' }, { text: agentMeta.name, cls: 'msg__agent' }, formatTime(Date.now())]),
    bodyNode(content, true),
  );
  node.append(footer(content, meta, agentMeta));
  stream.append(node);
  scrollToEnd(stream);
}

function metaRow(items) {
  const row = el('p', { class: 'msg__meta' });
  items.forEach((item, i) => {
    if (i > 0) row.append(el('span', { text: '·', 'aria-hidden': 'true' }));
    if (typeof item === 'string') row.append(el('span', { text: item }));
    else row.append(el('span', { class: item.cls, text: item.text }));
  });
  return row;
}

function bodyNode(content, isMarkdown) {
  const body = el('div', { class: 'msg__body' });
  if (isMarkdown) body.innerHTML = renderMarkdown(content);   // safe: escaped inside
  else body.textContent = content;                             // user text: never HTML
  return body;
}

function footer(content, meta, agentMeta) {
  const foot = el('div', { class: 'msg__footer' });

  // Honest tool/grounding tags (MP05) — only shown when true.
  if (meta?.toolsUsed?.length) foot.append(el('span', { class: 'msg__tag', text: `${meta.toolsUsed.join(' · ')}` }));
  if (meta?.grounded) foot.append(el('span', { class: 'msg__tag', text: 'web search' }));
  if (meta?.mode === 'crisis') foot.append(el('span', { class: 'msg__tag', text: 'crisis response' }));

  // Save action (MP06 §35).
  const save = el('button', { class: 'msg__save', type: 'button' });
  save.innerHTML = `${ICONS.save}<span>Save</span>`;
  save.addEventListener('click', async () => {
    try {
      await api.addSaved({
        type: 'answer', ref: content.slice(0, 40),
        title: content.replace(/[#*`]/g, '').slice(0, 60),
        summary: content.slice(0, 200),
        meta: { agent: agentMeta.id },
      });
      toast('Saved to your field notes.');
      save.querySelector('span').textContent = 'Saved';
    } catch { toast('Could not save that just now.', { tone: 'coral' }); }
  });
  foot.append(save);
  return foot;
}

function showThinking(stream) {
  const node = el('div', { class: 'chat__thinking' });
  node.innerHTML = `<span class="chat__thinking-dots" aria-hidden="true"><span></span><span></span><span></span></span>Artemis is thinking`;
  node.setAttribute('role', 'status');
  stream.append(node);
  scrollToEnd(stream);
  return node;
}

function appendError(stream, error, retry) {
  const message = error instanceof ApiError ? error.message : 'The signal dropped. Check your connection and try again.';
  const node = el('div', { class: 'chat__error', role: 'alert' });
  node.append(el('span', { text: message }));
  const btn = el('button', { type: 'button', text: 'Try again' });
  btn.addEventListener('click', () => { node.remove(); retry(); });
  node.append(btn);
  stream.append(node);
}

function reflectAgent(host, agentId) {
  const agent = getAgentSync(agentId);
  const nameEl = qs('[data-agent-name]', host);
  const tagEl = qs('[data-agent-tagline]', host);
  const chat = qs('.chat', host);
  if (nameEl) nameEl.textContent = agent.name;
  if (tagEl) tagEl.textContent = agent.tagline ?? '';
  if (chat) chat.style.setProperty('--accent', accentFor(agent));
}

/* -- utilities ------------------------------------------------------------ */

function autosize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
}

let pinnedToBottom = true;
function scrollToEnd(stream) {
  // Respect a user who has scrolled up to read (MP06 §30).
  const view = stream.closest('[data-view]') ?? document.scrollingElement;
  const nearBottom = view.scrollHeight - view.scrollTop - view.clientHeight < 200;
  if (pinnedToBottom || nearBottom) {
    requestAnimationFrame(() => view.scrollTo({ top: view.scrollHeight, behavior: 'smooth' }));
  }
}
