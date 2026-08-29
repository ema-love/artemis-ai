/**
 * Dashboard route table.
 *
 * Each route lazily imports its view module and renders into the shared #view
 * container, so a view's code only loads when first visited. The active
 * sidebar item is marked here, in one place, rather than in every view.
 *
 * cyber / safety / field-guide are lenses, not separate apps (MP08 §91): the
 * first two open the chat with that agent preselected; field-guide opens the
 * browse experience.
 */

import { qs, qsa } from '../../js/dom.js';

const view = () => qs('[data-view]');

// Monotonic token: each navigation claims the next value; an async render that
// finishes after a newer navigation started sees a stale token and does not
// write, so two views can never race into #view (e.g. redirecting a new user
// to onboarding while the Command Centre is still importing).
let renderToken = 0;

/** Render a lazily-imported module's default `render` into #view. */
const mount = (loader, arg) => async () => {
  const token = ++renderToken;
  const container = view();
  container.setAttribute('aria-busy', 'true');
  try {
    const module = await loader();
    if (token !== renderToken) return;          // a newer navigation superseded us
    await module.render(container, arg);
    if (token !== renderToken) return;
  } catch (error) {
    if (token !== renderToken) return;
    console.error('[artemis] view failed', error);
    container.innerHTML = '<p class="v-error">This part of Artemis is having trouble loading. Try again in a moment.</p>';
  } finally {
    if (token === renderToken) {
      container.removeAttribute('aria-busy');
      container.focus({ preventScroll: true });
      container.scrollTo?.(0, 0);
    }
  }
};

export const routes = [
  { path: '/dashboard',               nav: '/dashboard',              render: mount(() => import('./views/command-centre.js')) },
  { path: '/dashboard/welcome',       nav: '/dashboard',              render: mount(() => import('./views/onboarding.js')) },
  { path: '/dashboard/chat',          nav: '/dashboard',              render: mount(() => import('./views/chat.js')) },
  { path: '/dashboard/cyber',         nav: '/dashboard/cyber',        render: mount(() => import('./views/chat.js'), { agent: 'cyber-sentinel' }) },
  { path: '/dashboard/safety',        nav: '/dashboard/safety',       render: mount(() => import('./views/chat.js'), { agent: 'digital-safety' }) },
  { path: '/dashboard/field-guide',   nav: '/dashboard/field-guide',  render: mount(() => import('./views/field-guide.js')) },
  { path: '/dashboard/conversations', nav: '/dashboard/conversations',render: mount(() => import('./views/conversations.js')) },
  { path: '/dashboard/saved',         nav: '/dashboard/saved',        render: mount(() => import('./views/saved.js')) },
  { path: '/dashboard/security',      nav: '/dashboard/security',     render: mount(() => import('./views/security.js')) },
  { path: '/dashboard/profile',       nav: '/dashboard/profile',      render: mount(() => import('./views/profile.js')) },
  { path: '/dashboard/settings',      nav: '/dashboard/settings',     render: mount(() => import('./views/settings.js')) },
];

/** Highlight the sidebar item that owns the current route. */
export function markActiveNav(navPath) {
  qsa('[data-nav-item]').forEach((item) => {
    const href = item.getAttribute('href');
    if (href === navPath) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

// Wire nav highlighting to every route as it renders.
for (const route of routes) {
  const inner = route.render;
  route.render = async (...args) => { markActiveNav(route.nav); return inner(...args); };
}
