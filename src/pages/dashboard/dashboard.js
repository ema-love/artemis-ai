/**
 * Phase 03 auth gate controller (placeholder for the Phase 04 Command Centre).
 *
 * Drives the three states — loading, signed-out, signed-in — from the real
 * session. This is the proof that authentication works end to end: it asks the
 * server who is signed in, renders accordingly, and can sign out.
 *
 * The redirect for a signed-out visitor is a convenience, not the security
 * boundary. The boundary is server-side: every protected API route enforces
 * requireAuth regardless of what this page chooses to show.
 */

import { bootApp } from '../../js/app.js';
import { auth } from '../../js/auth.js';
import { qs, qsa } from '../../js/dom.js';

bootApp();

const states = new Map(qsa('[data-state]').map((el) => [el.dataset.state, el]));

function show(name) {
  for (const [key, el] of states) el.hidden = key !== name;
}

function fill(user) {
  qs('[data-user-name]').textContent = user.name;
  qs('[data-user-email]').textContent = user.email;
  const since = new Date(user.createdAt);
  qs('[data-user-since]').textContent = Number.isNaN(since.getTime())
    ? '—'
    : since.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

async function start() {
  show('loading');
  const user = await auth.init();

  if (!user) {
    show('signed-out');
    return;
  }

  fill(user);
  show('signed-in');

  qs('[data-logout]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    await auth.logout();
    // Full navigation so the landing page loads its own document cleanly.
    window.location.assign('/');
  });
}

start();
