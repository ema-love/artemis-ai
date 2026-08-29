/**
 * Shared application bootstrap.
 *
 * Everything every Artemis page needs, and nothing any single page needs.
 * Page entry points call `bootApp()` and then start their own modules — so
 * the navbar, the mark and the motion system behave identically on the
 * landing page, the auth pages and the dashboard without any of them
 * duplicating setup.
 *
 * Modules are booted independently and failure is contained: one throwing
 * module must not take the others with it, because the page has to stay
 * readable and navigable even when a decorative subsystem breaks.
 */

import { mountGraphics } from '../graphics/index.js';
import { initNav } from '../components/nav/nav.js';
import { initReveal } from '../components/reveal/reveal.js';
import { initPending } from './pending.js';

/**
 * @param {{modules?: Array<[string, Function]>}} options
 *   `modules` are page-specific and run after the shared set, in order.
 */
export function bootApp({ modules = [] } = {}) {
  const run = () => {
    document.documentElement.dataset.js = 'true';

    const sequence = [
      ['graphics',      mountGraphics],
      ['navigation',    initNav],
      ['pending state', initPending],
      ...modules,
      // Reveal runs last: it measures geometry the modules above create.
      ['reveal',        initReveal],
    ];

    for (const [name, init] of sequence) {
      try {
        init();
      } catch (error) {
        console.error(`[artemis] "${name}" failed to initialise`, error);
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}
