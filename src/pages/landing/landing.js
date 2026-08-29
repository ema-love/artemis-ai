/**
 * Landing page entry point.
 *
 * Phase 01 established the visual system; this file wires it to the shared
 * bootstrap. There is no authentication, no backend call and no model
 * integration on this page, and nothing in it pretends there is — controls
 * whose destination does not exist yet announce that plainly (see
 * js/pending.js).
 */

import { bootApp } from '../../js/app.js';
import { initLagosMap } from '../../components/lagos-map/lagos-map.js';
import { initSectionRail } from '../../components/section-rail/section-rail.js';

bootApp({
  modules: [
    ['lagos map',    initLagosMap],
    ['section rail', initSectionRail],
  ],
});
