/**
 * Frontend configuration.
 *
 * Everything the browser is allowed to know. No secrets reach this file, and
 * nothing here is trusted by the server: the backend re-validates every value
 * that arrives from a request. Agent metadata in particular is *public*
 * metadata — the system instructions that actually shape Artemis live on the
 * server and never leave it.
 */

/** Same-origin. The API is served by the same Express process as this page. */
export const API_BASE = '/api';

/** Abort a request rather than let a button sit locked forever. */
export const REQUEST_TIMEOUT_MS = 45_000;

/**
 * Application routes.
 *
 * One table, so navigation, the router and the server all agree on what
 * exists. `implemented` is the honest field: a route marked false has no page
 * behind it, and nothing in the UI may link to it as though it does.
 */
export const ROUTES = {
  landing:   { path: '/',                       page: 'landing',   implemented: true,  title: 'Artemis AI' },
  login:     { path: '/login',                  page: 'login',     implemented: false, title: 'Sign in', phase: '03' },
  signup:    { path: '/signup',                 page: 'signup',    implemented: false, title: 'Create account', phase: '03' },
  dashboard: { path: '/dashboard',              page: 'dashboard', implemented: false, title: 'Command Centre', phase: '04' },
  cyber:     { path: '/dashboard/cyber',        page: 'dashboard', implemented: false, title: 'Cyber Sentinel', phase: '04' },
  safety:    { path: '/dashboard/safety',       page: 'dashboard', implemented: false, title: 'Digital Safety', phase: '04' },
  guide:     { path: '/dashboard/field-guide',  page: 'dashboard', implemented: false, title: 'Lagos Field Guide', phase: '04' },
  discover:  { path: '/dashboard/discover',     page: 'dashboard', implemented: false, title: 'Discover', phase: '04' },
  saved:     { path: '/dashboard/saved',        page: 'dashboard', implemented: false, title: 'Saved', phase: '04' },
  security:  { path: '/dashboard/security',     page: 'dashboard', implemented: false, title: 'Security Health', phase: '04' },
  profile:   { path: '/dashboard/profile',      page: 'dashboard', implemented: false, title: 'Profile', phase: '04' },
  settings:  { path: '/dashboard/settings',     page: 'dashboard', implemented: false, title: 'Settings', phase: '04' },
};

/** Build metadata, surfaced in the UI so a preview never poses as a release. */
export const BUILD = {
  version: '0.2.0',
  phase: 'Foundation + intelligence layer',
  preview: true,
};

/** Keys used in localStorage. Preferences only — never credentials. */
export const STORAGE_KEYS = {
  agent: 'artemis:agent',
  draft: 'artemis:draft',
  dismissedHints: 'artemis:hints-dismissed',
};
