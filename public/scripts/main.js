/**
 * ARTEMIS AI — entry point.
 *
 * Phase 01: design system and landing page. There is no authentication, no
 * backend call and no model integration in this build, and nothing here
 * pretends there is.
 *
 * Every module is independent and fails soft: if one throws, the rest still
 * initialise and the page remains readable and navigable without JavaScript.
 */

import { mountGraphics } from './modules/graphics/index.js';
import { initNav } from './modules/nav.js';
import { initReveal } from './modules/reveal.js';
import { initLagosMap } from './modules/lagos-map.js';
import { initSectionIndex } from './modules/section-index.js';
import { initPending } from './modules/pending.js';

const MODULES = [
  ['graphics',      mountGraphics],
  ['navigation',    initNav],
  ['lagos map',     initLagosMap],
  ['section index', initSectionIndex],
  ['pending state', initPending],
  ['reveal',        initReveal],   // last: it reads geometry the others create
];

function boot() {
  document.documentElement.dataset.js = 'true';

  for (const [name, init] of MODULES) {
    try {
      init();
    } catch (error) {
      console.error(`[artemis] "${name}" failed to initialise`, error);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
