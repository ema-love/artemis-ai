/**
 * Routing.
 *
 * Artemis uses a hybrid, and the split is deliberate:
 *
 *   Separate documents for `/`, `/login`, `/signup`.
 *     These are entry points. People link to them, search engines index them,
 *     and each should paint without executing a routing bundle first. A real
 *     document per route also means no flash of an empty shell.
 *
 *   A client-side router inside `/dashboard/*`.
 *     The dashboard sub-views share a sidebar, a header and — critically — an
 *     open conversation. Re-loading the document to move from Cyber Sentinel
 *     to the Field Guide would throw that away. These views swap inside one
 *     shell.
 *
 * The alternative — routing every page client-side — would mean shipping a
 * router before the landing page can render, for one navigation a visitor
 * probably never makes. The alternative in the other direction — a document
 * per dashboard view — would drop conversation state on every click.
 *
 * The dashboard shell is Phase 04. This module is the router it will use, and
 * it is exercised now by the development chat harness.
 */

import { ROUTES } from './config.js';

const listeners = new Set();
let routeTable = new Map();
let current = null;

/**
 * @param {Array<{path: string, view: string, render: Function}>} routes
 * @param {{root?: string}} options  `root` is the path prefix the router owns.
 */
export function createRouter(routes, { root = '/dashboard' } = {}) {
  routeTable = new Map(routes.map((route) => [normalise(route.path), route]));

  const onPopState = () => resolve(location.pathname, { replace: true });

  // Intercept in-app links so navigation does not reload the shell. Anything
  // outside `root`, or explicitly marked, falls through to the browser.
  const onClick = (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    if (link.dataset.routerIgnore !== undefined) return;
    if (link.origin !== location.origin) return;
    if (!link.pathname.startsWith(root)) return;   // leave the shell entirely

    event.preventDefault();
    navigate(link.pathname + link.search);
  };

  window.addEventListener('popstate', onPopState);
  document.addEventListener('click', onClick);

  resolve(location.pathname, { replace: true });

  return {
    navigate,
    getCurrent: () => current,
    subscribe: (handler) => { listeners.add(handler); return () => listeners.delete(handler); },
    destroy() {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onClick);
      listeners.clear();
    },
  };
}

export function navigate(path, { replace = false } = {}) {
  const raw = String(path);                     // may carry a ?query
  const target = normalise(raw);                // route match ignores the query
  const here = location.pathname + location.search;
  if (raw === here && !replace) return;
  // Push the RAW path so the query survives in the URL and reaches the view;
  // resolve by the normalised path so the route table still matches.
  history[replace ? 'replaceState' : 'pushState']({ path: target }, '', raw);
  resolve(target, { replace });
}

function resolve(path, options) {
  const target = normalise(path);
  const route = routeTable.get(target);

  if (!route) {
    // Unknown sub-view: fall back to the shell's index rather than rendering
    // nothing. A genuinely unknown top-level path never reaches here — the
    // server answers that with a real 404.
    const fallback = routeTable.get(normalise([...routeTable.keys()][0] ?? '/'));
    if (!fallback) return;
    current = fallback;
  } else {
    current = route;
  }

  const definition = Object.values(ROUTES).find((entry) => normalise(entry.path) === current.path);
  if (definition?.title) document.title = `${definition.title} — Artemis AI`;

  current.render?.(current, options);
  for (const listener of listeners) listener(current, options);
}

/** Trailing slashes are not meaningful; `/dashboard/` and `/dashboard` match. */
function normalise(path) {
  const trimmed = String(path).split('?')[0].split('#')[0].replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}
