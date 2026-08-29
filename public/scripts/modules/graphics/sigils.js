/**
 * SIGILS — the graphic for each intelligence system, plus the science diagram.
 *
 * Each is a distinct visual vocabulary, not a recoloured copy of the others:
 *   cyber-sentinel  radar + shield + signal
 *   digital-safety  fingerprint + identity layers
 *   lagos-guide     abstract districts + compass
 *   heat-diagram    a field-notebook cross-section
 *
 * All decorative (aria-hidden). Motion lives in CSS.
 */

import { polar, round } from '../../utils/dom.js';

/* -- Cyber Sentinel ------------------------------------------------------- */
export function cyberSigil() {
  const C = 100;
  let arcs = '';
  // Three concentric detection arcs, each opening on the same bearing.
  [40, 60, 80].forEach((r, i) => {
    const a = polar(C, C, r, 210);
    const b = polar(C, C, r, 150);
    arcs += `<path d="M${round(a.x)} ${round(a.y)} A${r} ${r} 0 1 1 ${round(b.x)} ${round(b.y)}"
             fill="none" stroke="var(--color-mint)" stroke-opacity="${0.5 - i * 0.13}" stroke-width="1"/>`;
  });
  let ticks = '';
  for (let deg = 0; deg < 360; deg += 15) {
    const p1 = polar(C, C, 88, deg);
    const p2 = polar(C, C, 92, deg);
    ticks += `<line x1="${round(p1.x)}" y1="${round(p1.y)}" x2="${round(p2.x)}" y2="${round(p2.y)}"
              stroke="var(--color-mint)" stroke-opacity="0.28" stroke-width="1"/>`;
  }
  return `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  ${ticks}
  ${arcs}
  <!-- Shield: geometric, drawn from straight lines and one curve. Not a badge. -->
  <path d="M100 46 L136 62 V102 Q136 134 100 152 Q64 134 64 102 V62 Z"
        fill="none" stroke="var(--color-acid)" stroke-opacity="0.75" stroke-width="1.25"/>
  <path d="M100 46 V152" stroke="var(--color-acid)" stroke-opacity="0.22" stroke-width="1"/>
  <path d="M64 92 H136"  stroke="var(--color-acid)" stroke-opacity="0.22" stroke-width="1"/>
  <!-- Signal returns -->
  <circle cx="100" cy="98" r="4"  fill="var(--color-mint)"/>
  <circle cx="100" cy="98" r="13" fill="none" stroke="var(--color-mint)" stroke-opacity="0.4" stroke-width="1"/>
  <circle cx="146" cy="66" r="2.5" fill="var(--color-acid)"/>
  <circle cx="54"  cy="128" r="2.5" fill="var(--color-mint)" fill-opacity="0.7"/>
  <circle cx="158" cy="126" r="2"   fill="var(--color-mint)" fill-opacity="0.5"/>
</svg>`;
}

/* -- Digital Safety ------------------------------------------------------- */
export function safetySigil() {
  // Fingerprint built from nested elliptical arcs, opened on the left so it
  // reads as identity rather than as a security-vendor logo.
  let ridges = '';
  for (let i = 0; i < 7; i += 1) {
    const rx = 16 + i * 10;
    const ry = 22 + i * 12;
    const open = i % 2 === 0 ? 0.72 : 0.88;
    ridges += `<ellipse cx="100" cy="100" rx="${rx}" ry="${ry}"
               fill="none" stroke="var(--color-coral)" stroke-opacity="${round(0.62 - i * 0.06, 2)}"
               stroke-width="1.25" stroke-linecap="round"
               stroke-dasharray="${round(2 * Math.PI * ((rx + ry) / 2) * open)} 999"
               transform="rotate(${-108 + i * 5} 100 100)"/>`;
  }
  return `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  ${ridges}
  <circle cx="100" cy="100" r="3" fill="var(--color-coral)"/>
  <!-- Privacy layers: three hairline brackets around the print -->
  <path d="M40 44 H30 V54"   fill="none" stroke="var(--color-coral)" stroke-opacity="0.45" stroke-width="1"/>
  <path d="M160 44 H170 V54" fill="none" stroke="var(--color-coral)" stroke-opacity="0.45" stroke-width="1"/>
  <path d="M40 156 H30 V146" fill="none" stroke="var(--color-coral)" stroke-opacity="0.45" stroke-width="1"/>
  <path d="M160 156 H170 V146" fill="none" stroke="var(--color-coral)" stroke-opacity="0.45" stroke-width="1"/>
  <line x1="16" y1="100" x2="6" y2="100" stroke="var(--color-coral)" stroke-opacity="0.3" stroke-width="1"/>
  <line x1="184" y1="100" x2="194" y2="100" stroke="var(--color-coral)" stroke-opacity="0.3" stroke-width="1"/>
</svg>`;
}

/* -- Lagos Field Guide ---------------------------------------------------- */
export function guideSigil() {
  let grid = '';
  for (let x = 20; x <= 380; x += 20) grid += `<line x1="${x}" y1="0" x2="${x}" y2="240"/>`;
  for (let y = 20; y <= 220; y += 20) grid += `<line x1="0" y1="${y}" x2="400" y2="${y}"/>`;
  return `
<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <g stroke="var(--color-violet)" stroke-opacity="0.10" stroke-width="1">${grid}</g>
  <!-- Landmass split by water, the shape every Lagos map has -->
  <path d="M0 96 Q120 56 232 88 Q330 116 400 92" fill="none"
        stroke="var(--color-violet)" stroke-opacity="0.42" stroke-width="1.25"/>
  <path d="M0 172 Q140 148 268 178 Q346 196 400 182" fill="none"
        stroke="var(--color-violet)" stroke-opacity="0.28" stroke-width="1.25"/>
  <path d="M0 96 Q120 56 232 88 Q330 116 400 92 L400 182 Q346 196 268 178 Q140 148 0 172 Z"
        fill="var(--color-violet)" fill-opacity="0.06"/>
  <!-- Arterials -->
  <g fill="none" stroke="var(--color-violet)" stroke-opacity="0.30" stroke-width="1">
    <path d="M44 0 Q76 80 130 132 Q176 176 210 240"/>
    <path d="M300 12 Q286 96 320 154 Q344 200 372 240"/>
    <path d="M0 214 Q120 196 240 214 Q330 228 400 210"/>
  </g>
  <!-- District nodes -->
  <g fill="var(--color-violet)">
    <rect x="126" y="128" width="7" height="7" transform="rotate(45 129.5 131.5)"/>
    <rect x="314" y="150" width="7" height="7" transform="rotate(45 317.5 153.5)" fill-opacity="0.7"/>
    <rect x="58" y="66"  width="6" height="6" transform="rotate(45 61 69)" fill-opacity="0.5"/>
    <rect x="238" y="196" width="6" height="6" transform="rotate(45 241 199)" fill-opacity="0.5"/>
  </g>
  <!-- Compass: north only. A field guide knows which way is up. -->
  <g transform="translate(352 44)">
    <circle r="18" fill="none" stroke="var(--color-violet)" stroke-opacity="0.35" stroke-width="1"/>
    <path d="M0 -13 L5 4 L0 0 L-5 4 Z" fill="var(--color-violet)" fill-opacity="0.9"/>
    <line x1="0" y1="-22" x2="0" y2="-18" stroke="var(--color-violet)" stroke-opacity="0.6" stroke-width="1"/>
  </g>
</svg>`;
}

/* -- Science: heat cross-section ------------------------------------------
   A field-notebook diagram of why a coastal, built-up city holds its heat.
   Drawn on paper, so it uses the .dg-* classes from field-note.css. */
export function heatDiagram() {
  return `
<svg viewBox="0 0 520 300" aria-hidden="true" focusable="false">
  <!-- Ground line -->
  <line class="dg-line" x1="20" y1="238" x2="500" y2="238"/>

  <!-- Incoming shortwave radiation -->
  <g class="dg-accent">
    <path d="M96 40 L128 96"/><path d="M156 40 L188 96"/><path d="M216 40 L248 96"/>
    <path d="M124 88 L128 96 L120 98"/><path d="M184 88 L188 96 L180 98"/><path d="M244 88 L248 96 L240 98"/>
  </g>
  <text class="dg-text" x="96" y="32">SOLAR INPUT</text>

  <!-- Built surfaces: absorbing through the day -->
  <g class="dg-solid">
    <rect x="96" y="150" width="34" height="88"/>
    <rect x="140" y="122" width="26" height="116"/>
    <rect x="176" y="166" width="42" height="72"/>
    <rect x="228" y="138" width="30" height="100"/>
  </g>
  <g class="dg-hair">
    <rect x="96" y="150" width="34" height="88"/>
    <rect x="140" y="122" width="26" height="116"/>
    <rect x="176" y="166" width="42" height="72"/>
    <rect x="228" y="138" width="30" height="100"/>
  </g>
  <text class="dg-text" x="96" y="258">BUILT SURFACE &#183; ABSORBS BY DAY</text>

  <!-- Re-radiated longwave, after sunset -->
  <g class="dg-accent">
    <path d="M113 142 L113 112"/><path d="M109 120 L113 112 L117 120"/>
    <path d="M153 114 L153 84"/> <path d="M149 92 L153 84 L157 92"/>
    <path d="M197 158 L197 128"/><path d="M193 136 L197 128 L201 136"/>
  </g>
  <text class="dg-text" x="240" y="104">RE-RADIATED AFTER SUNSET</text>

  <!-- Water: high thermal mass, slow to release -->
  <path class="dg-water" d="M330 238 Q410 228 500 234 L500 262 L330 262 Z"/>
  <path class="dg-violet" d="M330 238 Q410 228 500 234"/>
  <text class="dg-text" x="352" y="280">LAGOON &#183; ATLANTIC</text>

  <!-- Moisture flux -->
  <g class="dg-violet">
    <path d="M378 232 Q386 204 378 178"/><path d="M372 188 L378 178 L384 188"/>
    <path d="M448 232 Q456 204 448 178"/><path d="M442 188 L448 178 L454 188"/>
  </g>
  <text class="dg-text" x="330" y="158">EVAPORATION &#8594; HUMIDITY</text>

  <!-- Measure line -->
  <g class="dg-hair">
    <path d="M20 288 L500 288"/>
    <path d="M20 282 L20 294"/><path d="M500 282 L500 294"/>
  </g>
  <text class="dg-text" x="150" y="298">INLAND &#8594; COAST</text>
</svg>`;
}

/** Registry consumed by graphics/index.js via data-graphic="…". */
export const SIGILS = {
  'cyber-sentinel': cyberSigil,
  'digital-safety': safetySigil,
  'lagos-guide': guideSigil,
  'heat-diagram': heatDiagram,
};
