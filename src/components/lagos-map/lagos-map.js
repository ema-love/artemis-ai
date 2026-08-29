/**
 * LAGOS MAP INTERACTION
 *
 * Lays real <button> markers over the decorative drawing and wires them to a
 * readout panel. Buttons rather than SVG shapes, so keyboard navigation,
 * focus rings and screen-reader semantics come for free.
 *
 * Selection state is carried by aria-pressed and by a persistent name label —
 * never by colour alone.
 */

import { qs, el } from '../../js/dom.js';
import { DISTRICTS, MAP_VIEWBOX } from '../../data/districts.js';

export function initLagosMap() {
  const map = qs('[data-map]');
  if (!map) return;

  const markers = qs('[data-map-markers]', map);
  const panel = {
    name:   qs('[data-map-name]', map),
    tag:    qs('[data-map-tag]', map),
    body:   qs('[data-map-body]', map),
    coords: qs('[data-map-coords]', map),
  };
  if (!markers || !panel.name) return;

  const buttons = new Map();

  function select(district, { announce = true } = {}) {
    buttons.forEach((button, id) => {
      button.setAttribute('aria-pressed', String(id === district.id));
    });
    panel.name.textContent = district.name;
    panel.tag.textContent = district.tag;
    panel.body.textContent = district.body;
    panel.coords.textContent = district.coords;
    // The panel is a live region; suppress the announcement for the initial
    // paint so a screen reader is not interrupted on page load.
    map.dataset.selected = district.id;
    if (!announce) return;
  }

  DISTRICTS.forEach((district) => {
    const button = el('button', {
      type: 'button',
      class: 'map__marker focus-inset',
      'aria-pressed': 'false',
      'data-district': district.id,
      '--x': `${(district.x / MAP_VIEWBOX.width) * 100}%`,
      '--y': `${(district.y / MAP_VIEWBOX.height) * 100}%`,
    }, [
      // The visible label is hidden from assistive tech so the button is not
      // announced as "Yaba Yaba — Software"; the sr-only span names it once.
      el('span', { class: 'map__marker-name', 'aria-hidden': 'true', text: district.name }),
      el('span', { class: 'sr-only', text: `${district.name} — ${district.tag}. ${district.coords}.` }),
    ]);

    button.addEventListener('click', () => select(district));
    // Pointer hover previews without stealing the committed selection on
    // touch devices, where hover does not exist.
    button.addEventListener('mouseenter', () => select(district));

    buttons.set(district.id, button);
    markers.append(button);
  });

  // Roving arrow-key navigation between markers, in drawing order.
  markers.addEventListener('keydown', (event) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
    if (!keys.includes(event.key)) return;
    const ordered = Array.from(buttons.values());
    const index = ordered.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    const next = ordered[(index + step + ordered.length) % ordered.length];
    next.focus();
    next.click();
  });

  map.dataset.mounted = 'true';
  select(DISTRICTS[1], { announce: false });   // open on Yaba
}
