/**
 * Small shared UI helpers for the dashboard: toasts, view scaffolding, and the
 * greeting. Kept tiny and dependency-free — these are conveniences the views
 * reuse, not a framework.
 */

import { el, qs } from '../../js/dom.js';

/**
 * Brief confirmation of what just happened (MP06 §35, §70). Non-blocking,
 * announced politely, auto-dismissed. Never a modal.
 */
export function toast(message, { tone = 'mint', duration = 2600 } = {}) {
  const host = qs('[data-toasts]');
  if (!host) return;
  const node = el('div', { class: `toast${tone === 'coral' ? ' toast--coral' : ''}`, text: message });
  host.append(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 200ms';
    setTimeout(() => node.remove(), 220);
  }, duration);
}

/** A time-of-day greeting. Kept subtle; varies so it is not identical each visit. */
export function greeting(name) {
  const hour = new Date().getHours();
  const part = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = (name ?? '').trim().split(/\s+/)[0] || 'explorer';
  return `${part}, ${first}.`;
}

/** Section header used across views: mono eyebrow + display title. */
export function viewHeader({ eyebrow, title, aside }) {
  return `
    <header class="v-head">
      <p class="meta"><span class="meta__index">${eyebrow ?? 'Artemis'}</span>
        <span class="meta__rule" aria-hidden="true"></span></p>
      <h1 class="v-head__title">${title}</h1>
      ${aside ? `<p class="v-head__aside">${aside}</p>` : ''}
    </header>`;
}

/**
 * A deliberate empty state (MP06 §73): what is missing, why it matters, what to
 * do next. Never a blank panel.
 */
export function emptyState({ title, body, actionLabel, actionHref }) {
  return `
    <div class="empty">
      <span class="empty__mark" data-graphic="mark-compact" aria-hidden="true"></span>
      <h2 class="empty__title">${title}</h2>
      <p class="empty__body">${body}</p>
      ${actionLabel ? `<a class="btn btn--secondary" href="${actionHref}">${actionLabel}</a>` : ''}
    </div>`;
}

/** A calm inline loading line, in Artemis's voice. */
export function loading(label = 'Loading…') {
  return `<p class="v-loading mono"><span class="v-loading__dots" aria-hidden="true"><span></span><span></span><span></span></span>${label}</p>`;
}
