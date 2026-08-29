/**
 * Command Centre entry point.
 *
 * Resolves the three top-level states before any private content renders
 * (MP06 §61): checking → signed-out → app. Then it boots the shell (sidebar,
 * logout, mobile drawer), loads the agent list, and hands off to the client
 * router, which swaps sub-views inside the shell.
 *
 * A signed-out visitor is redirected to /login. This is a convenience; the
 * real boundary is server-side — every /api dashboard route requires a session.
 */

import { bootApp } from '../../js/app.js';
import { auth } from '../../js/auth.js';
import { getState, update } from '../../js/state.js';
import { loadAgents } from '../../data/agents.js';
import { mountGraphics } from '../../graphics/index.js';
import { qs, qsa } from '../../js/dom.js';
import { createRouter } from '../../js/router.js';
import { routes } from './routes.js';

async function start() {
  const user = await auth.init();

  if (!user) {
    // No session. Show the calm gate briefly, then send them to sign in.
    reveal('[data-signed-out]');
    mountGraphics(qs('[data-signed-out]'));
    setTimeout(() => { window.location.assign('/login'); }, 1200);
    return;
  }

  await loadAgents();
  update({ currentAgent: getState().currentAgent ?? 'auto' });

  reveal('[data-app]');
  bootApp();                 // mark, motion, graphics inside the shell
  wireShell();

  // New users who have not finished onboarding start there (MP06 §10). Set the
  // path BEFORE the router resolves, so it renders onboarding directly instead
  // of rendering the Command Centre and then racing a redirect over it.
  if (!user.preferences?.onboarded && location.pathname === '/dashboard') {
    history.replaceState({}, '', '/dashboard/welcome');
  }

  createRouter(routes, { root: '/dashboard' });
}

function reveal(selector) {
  qs('[data-boot]').hidden = true;
  qs(selector).hidden = false;
}

function wireShell() {
  // Logout (both sidebar buttons share the data-logout hook).
  qsa('[data-logout]').forEach((button) => button.addEventListener('click', async () => {
    button.disabled = true;
    await auth.logout();
    window.location.assign('/');
  }));

  // Mobile drawer.
  const sidebar = qs('[data-sidebar]');
  const toggle = qs('[data-sidebar-toggle]');
  const scrim = qs('[data-scrim]');
  const setOpen = (open) => {
    sidebar.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    scrim.hidden = !open;
  };
  toggle?.addEventListener('click', () => setOpen(sidebar.dataset.open !== 'true'));
  scrim?.addEventListener('click', () => setOpen(false));
  // Close the drawer after navigating within it.
  qsa('[data-nav-item]', sidebar).forEach((item) => item.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
