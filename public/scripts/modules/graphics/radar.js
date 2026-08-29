/**
 * ARTEMIS INTELLIGENCE VISUAL
 *
 * Builds the hero instrument as inline SVG: orbital rings, a graduated bezel,
 * a rotating sweep, nodes that flare as the beam crosses them, and a pulsing
 * centre carrying the Artemis mark.
 *
 * The graphic is decorative. All of the readable information beside it lives
 * in HTML, so nothing here needs to reach assistive technology.
 *
 * Motion is driven entirely by CSS (components/radar.css) so that
 * prefers-reduced-motion is honoured in one place.
 */

import { polar, round } from '../../utils/dom.js';
import { markFull } from './logo.js';

const SIZE = 600;
const C = SIZE / 2;

/** Bearings are in degrees clockwise from north, matching the sweep. */
const NODES = [
  { bearing: 28,  radius: 232, tone: 'mint',   size: 2.4 },
  { bearing: 74,  radius: 158, tone: 'violet', size: 2.8 },
  { bearing: 121, radius: 246, tone: 'mint',   size: 2.0 },
  { bearing: 163, radius: 112, tone: 'mint',   size: 2.4 },
  { bearing: 205, radius: 208, tone: 'coral',  size: 2.8 },
  { bearing: 246, radius: 142, tone: 'mint',   size: 2.0 },
  { bearing: 292, radius: 254, tone: 'violet', size: 2.4 },
  { bearing: 334, radius: 178, tone: 'mint',   size: 2.4 },
];

/* Must match --dur-sweep, and the beam animation in components/radar.css:
   a node's ping is timed against this period. */
const SWEEP_SECONDS = 14;

function buildBezel(radius) {
  let out = '';
  for (let deg = 0; deg < 360; deg += 5) {
    const major = deg % 45 === 0;
    const inner = polar(C, C, radius - (major ? 12 : 5), deg);
    const outer = polar(C, C, radius, deg);
    out += `<line class="radar__tick${major ? ' radar__tick--major' : ''}" ` +
           `x1="${round(inner.x)}" y1="${round(inner.y)}" ` +
           `x2="${round(outer.x)}" y2="${round(outer.y)}"/>`;
  }
  return `<g class="radar__bezel">${out}</g>`;
}

function buildNodes() {
  return NODES.map((node) => {
    const { x, y } = polar(C, C, node.radius, node.bearing);
    // The beam reaches this bearing at t = (bearing/360) * period. A negative
    // delay of (period - t) starts the ping at exactly that moment.
    const passAt = (node.bearing / 360) * SWEEP_SECONDS;
    const delay = round(-(SWEEP_SECONDS - passAt), 2);
    return `
      <g class="radar__node radar__node--${node.tone}" style="--ping-delay:${delay}s">
        <circle class="radar__node-halo" cx="${round(x)}" cy="${round(y)}" r="11"/>
        <circle class="radar__node-core" cx="${round(x)}" cy="${round(y)}" r="${node.size}"/>
      </g>`;
  }).join('');
}

/** Target brackets on two nodes — an instrument reading something. */
function buildBrackets() {
  return [NODES[1], NODES[4]].map((node) => {
    const { x, y } = polar(C, C, node.radius, node.bearing);
    const s = 13;
    const tone = node.tone === 'coral' ? 'var(--color-coral)' : 'var(--color-violet)';
    const corner = (dx, dy) => `
      <path d="M${round(x + dx * s)} ${round(y + dy * s - dy * 5)}
               L${round(x + dx * s)} ${round(y + dy * s)}
               L${round(x + dx * s - dx * 5)} ${round(y + dy * s)}"
            fill="none" stroke="${tone}" stroke-opacity="0.55" stroke-width="1"/>`;
    return `<g>${corner(-1, -1)}${corner(1, -1)}${corner(-1, 1)}${corner(1, 1)}</g>`;
  }).join('');
}

export function radarSVG() {
  return `
<svg class="radar__svg" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true" focusable="false">
  <!-- Orbital rings -->
  <circle class="radar__ring radar__ring--dim"  cx="${C}" cy="${C}" r="284"/>
  <circle class="radar__ring radar__ring--dash" cx="${C}" cy="${C}" r="268"/>
  <circle class="radar__ring"                   cx="${C}" cy="${C}" r="212"/>
  <circle class="radar__ring radar__ring--dim"  cx="${C}" cy="${C}" r="156"/>
  <circle class="radar__ring radar__ring--live" cx="${C}" cy="${C}" r="100"/>

  <!-- Lattice: cardinal crosshairs plus quieter diagonals -->
  <g class="radar__cross">
    <line x1="${C - 284}" y1="${C}" x2="${C + 284}" y2="${C}"/>
    <line x1="${C}" y1="${C - 284}" x2="${C}" y2="${C + 284}"/>
    <line x1="${round(C - 201)}" y1="${round(C - 201)}" x2="${round(C + 201)}" y2="${round(C + 201)}" opacity="0.6"/>
    <line x1="${round(C + 201)}" y1="${round(C - 201)}" x2="${round(C - 201)}" y2="${round(C + 201)}" opacity="0.6"/>
  </g>

  ${buildBezel(284)}
  ${buildNodes()}
  ${buildBrackets()}

  <!-- Centre signal: three expanding pulses behind the mark -->
  <circle class="radar__pulse"            cx="${C}" cy="${C}" r="62"/>
  <circle class="radar__pulse radar__pulse--b" cx="${C}" cy="${C}" r="62"/>
  <circle class="radar__pulse radar__pulse--c" cx="${C}" cy="${C}" r="62"/>
  <circle class="radar__core" cx="${C}" cy="${C}" r="56"/>

  <!-- Artemis mark at the hub. The full drawing, rendered around 80px — well
       above the size at which its detail survives. -->
  <g class="radar__mark" transform="translate(${C - 37} ${C - 37}) scale(1.15)">
    ${markFull({ stroke: 1.7 })}
  </g>
</svg>`;
}
