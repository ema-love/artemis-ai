/**
 * NAVIGATION
 *
 * Two responsibilities:
 *   1. the mobile drawer (open/close, focus trap, Escape, scroll lock)
 *   2. the navbar's at-top state, which keeps the hero unobstructed
 *
 * The drawer is a modal surface, so it takes focus, traps it, restores it on
 * close, and hides the rest of the document from assistive technology.
 */

import { qs, qsa } from '../../js/dom.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function initNav() {
  const nav = qs('[data-nav]');
  const toggle = qs('[data-nav-toggle]');
  const drawer = qs('[data-drawer]');
  if (!nav || !toggle || !drawer) return;

  const main = qs('#main');
  const footer = qs('[data-footer]');
  let lastFocused = null;

  const isOpen = () => drawer.dataset.open === 'true';

  function lockScroll(locked) {
    if (locked) {
      const gap = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.setProperty('--scrollbar-width', `${gap}px`);
      document.body.setAttribute('data-scroll-locked', '');
    } else {
      document.body.removeAttribute('data-scroll-locked');
      document.body.style.removeProperty('--scrollbar-width');
    }
  }

  function setBackgroundHidden(hidden) {
    // Content behind a modal surface should not be reachable by a screen
    // reader while the drawer is open.
    [main, footer].forEach((node) => {
      if (!node) return;
      if (hidden) node.setAttribute('aria-hidden', 'true');
      else node.removeAttribute('aria-hidden');
    });
  }

  function open() {
    lastFocused = document.activeElement;
    drawer.dataset.open = 'true';
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    lockScroll(true);
    setBackgroundHidden(true);
    const first = qs(FOCUSABLE, drawer);
    if (first) first.focus();
  }

  function close({ restoreFocus = true } = {}) {
    drawer.dataset.open = 'false';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    lockScroll(false);
    setBackgroundHidden(false);
    if (restoreFocus && lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  toggle.addEventListener('click', () => (isOpen() ? close() : open()));

  // Selecting a destination closes the drawer and hands focus to the page, so
  // keyboard users continue from the section rather than from the trigger.
  qsa('a[href^="#"]', drawer).forEach((link) => {
    link.addEventListener('click', () => {
      close({ restoreFocus: false });
      const target = qs(link.getAttribute('href'));
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== 'Tab') return;

    // Focus trap.
    const focusables = qsa(FOCUSABLE, drawer).filter((node) => node.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // Leaving the mobile range while open would strand the drawer off-screen.
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
    if (event.matches && isOpen()) close({ restoreFocus: false });
  });

  // -- At-top state -------------------------------------------------------
  const sentinel = qs('[data-nav-sentinel]');
  if (sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => { nav.dataset.atTop = String(entry.isIntersecting); },
      { threshold: 0 },
    ).observe(sentinel);
  } else {
    nav.dataset.atTop = 'false';
  }
}
