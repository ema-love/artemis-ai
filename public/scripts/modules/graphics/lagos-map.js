/**
 * ABSTRACT LAGOS DRAWING
 *
 * A survey-sheet rendering of the city: hairline lattice, lagoon and ocean
 * masses, arterial lines, coordinate ticks and two named routes.
 *
 * This is a diagram, not a map. Nothing here is to scale and it must not be
 * used for navigation. Real geometry arrives with the mapping work in
 * Phase 07 — until then the section labels itself as illustrative.
 *
 * Decorative: the interactive district markers are real HTML buttons layered
 * on top by modules/lagos-map.js.
 */

import { DISTRICTS, ROUTES, MAP_VIEWBOX, findDistrict } from '../../data/districts.js';

const { width: W, height: H } = MAP_VIEWBOX;

function lattice() {
  let out = '';
  for (let x = 40; x < W; x += 40) out += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  for (let y = 40; y < H; y += 40) out += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  return `<g class="map__grid">${out}</g>`;
}

/** Coordinate graduations along the top and left edges. */
function graduations() {
  let out = '';
  for (let x = 80; x < W; x += 80) out += `<line x1="${x}" y1="0" x2="${x}" y2="10"/>`;
  for (let y = 80; y < H; y += 80) out += `<line x1="0" y1="${y}" x2="10" y2="${y}"/>`;
  return `<g class="map__tick">${out}</g>`;
}

/** A smooth polyline through the given points using quadratic midpoints. */
function curveThrough(points) {
  if (points.length < 2) return '';
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const mid = {
      x: (points[i].x + points[i + 1].x) / 2,
      y: (points[i].y + points[i + 1].y) / 2,
    };
    d += ` Q${points[i].x} ${points[i].y} ${mid.x} ${mid.y}`;
  }
  const last = points[points.length - 1];
  d += ` T${last.x} ${last.y}`;
  return d;
}

function routes() {
  return ROUTES.map((route) => {
    const points = route.through.map(findDistrict).filter(Boolean);
    return `<path class="map__route map__route--${route.id}" d="${curveThrough(points)}"/>`;
  }).join('');
}

export function lagosMapSVG() {
  return `
<svg class="map__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"
     aria-hidden="true" focusable="false">
  ${lattice()}
  ${graduations()}

  <!-- Lagoon mass: the water the city wraps around -->
  <path class="map__water" d="M486 176 Q640 108 838 146 Q1020 180 1088 262
        Q1122 320 1050 358 Q940 400 812 372 Q690 346 592 300 Q498 256 486 176 Z"/>

  <!-- Atlantic band along the southern edge -->
  <path class="map__ocean" d="M0 596 Q300 566 620 584 Q900 600 1200 574 L1200 620 L0 620 Z"/>
  <path class="map__road" d="M0 596 Q300 566 620 584 Q900 600 1200 574" opacity="0.5"/>

  <!-- Arterials. Bent, not straight — nothing in Lagos is straight. -->
  <g class="map__road">
    <path d="M120 40 Q210 190 300 268 Q400 352 470 452"/>
    <path d="M28 300 Q180 316 340 300 Q470 288 560 330"/>
    <path d="M470 452 Q560 470 668 540 Q820 560 1180 508" class="map__road--major"/>
    <path d="M250 118 Q396 150 470 264 Q520 344 592 452"/>
    <path d="M336 302 Q420 380 452 468"/>
    <path d="M668 540 Q812 500 942 516 Q1100 534 1190 470"/>
    <path d="M1200 200 Q1080 260 1040 352 Q1000 456 942 516"/>
  </g>

  <!-- Bridges: the three crossings, drawn as ladders -->
  <g class="map__road map__road--major">
    <path d="M392 388 L432 452"/>
    <path d="M470 356 L512 430"/>
    <path d="M616 372 L660 500"/>
  </g>

  ${routes()}

  <!-- Frame + corner registration -->
  <rect class="map__frame" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>

  <text class="map__legend" x="20" y="26">6.45&#176;N &#8212; 6.61&#176;N</text>
  <text class="map__legend" x="${W - 20}" y="26" text-anchor="end">3.35&#176;E &#8212; 3.59&#176;E</text>
  <text class="map__legend" x="20" y="${H - 18}">ABSTRACT SURVEY &#183; NOT TO SCALE</text>
  <text class="map__legend" x="${W - 20}" y="${H - 18}" text-anchor="end">ATLANTIC</text>
</svg>`;
}

export { DISTRICTS };
