/**
 * SECTION RAIL
 *
 * A quiet fixed instrument reading the current section as "03 / 09", with a
 * hairline progress track. Purely a reading of state the page already
 * expresses through its headings, so the rail itself is aria-hidden.
 */

import { qs, qsa } from '../utils/dom.js';

export function initSectionIndex() {
  const rail = qs('[data-rail]');
  const sections = qsa('[data-section-index]');
  if (!rail || sections.length === 0 || !('IntersectionObserver' in window)) return;

  const value = qs('[data-rail-value]', rail);
  const total = qs('[data-rail-total]', rail);
  const thumb = qs('[data-rail-thumb]', rail);
  const count = sections.length;

  total.textContent = String(count).padStart(2, '0');

  const observer = new IntersectionObserver((entries) => {
    // The section occupying the most of the viewport wins.
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;

    const index = Number(visible.target.dataset.sectionIndex);
    value.textContent = String(index).padStart(2, '0');
    thumb.style.setProperty('--progress', `${(index / count) * 100}%`);
    // The rail is fixed over a page that flips to paper; retint it or it
    // disappears against the light ground.
    rail.dataset.tone = visible.target.classList.contains('on-paper') ? 'paper' : 'ink';
    syncNav(visible.target.id);
  }, { threshold: [0.15, 0.5, 0.85], rootMargin: '-20% 0px -40% 0px' });

  sections.forEach((section) => observer.observe(section));

  // Mirror the active section onto the desktop navigation.
  const navLinks = qsa('[data-nav] .nav__link');
  function syncNav(id) {
    navLinks.forEach((link) => {
      const matches = link.getAttribute('href') === `#${id}`;
      if (matches) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
}
