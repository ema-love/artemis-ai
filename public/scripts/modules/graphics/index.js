/**
 * Graphic mounting.
 *
 * Any element carrying data-graphic="<key>" receives the matching decorative
 * SVG. Keeping the large drawings in modules rather than in index.html keeps
 * the document readable and lets each graphic be edited in isolation.
 *
 * Everything mounted here is decorative and aria-hidden; the page is fully
 * understandable with these graphics absent.
 */

import { qsa, mountSVG } from '../../utils/dom.js';
import { SIGILS } from './sigils.js';
import { radarSVG } from './radar.js';
import { lagosMapSVG } from './lagos-map.js';
import { markSVG } from './logo.js';

const REGISTRY = {
  ...SIGILS,
  'artemis-radar': radarSVG,
  'lagos-map': lagosMapSVG,
  // The mark renders at 22px in the lockups, below the full drawing's floor.
  'mark-compact': () => markSVG({ compact: true, size: 24 }),
  'mark-full': () => markSVG({ size: 64 }),
};

export function mountGraphics(scope = document) {
  qsa('[data-graphic]', scope).forEach((host) => {
    const build = REGISTRY[host.dataset.graphic];
    if (!build) {
      console.warn(`[artemis] unknown graphic "${host.dataset.graphic}"`);
      return;
    }
    mountSVG(host, build());
  });
}
