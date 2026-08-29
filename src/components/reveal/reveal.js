/**
 * SCROLL REVEAL
 *
 * Opacity and a short translate, once, on entry. No parallax, no pinning, no
 * scroll-driven scrubbing.
 *
 * Content is visible by default. The hidden state is only applied after this
 * module confirms it can un-hide it (data-reveal-ready on <html>), so a JS
 * failure leaves a fully readable page rather than a blank one.
 */

import { qsa } from '../../js/dom.js';
import { prefersReducedMotion } from '../../js/motion.js';

export function initReveal() {
  const targets = qsa('[data-reveal]');
  if (targets.length === 0) return;

  // Reduced motion or no IntersectionObserver: leave everything visible.
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;

  document.documentElement.dataset.revealReady = 'true';

  // Index staggered children so CSS can offset each one.
  qsa('[data-reveal-stagger]').forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      child.style.setProperty('--i', String(i));
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.dataset.revealed = 'true';
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  targets.forEach((target) => observer.observe(target));

  // Anything already on screen at load reveals immediately, without waiting
  // for a scroll event that may never come.
  requestAnimationFrame(() => {
    targets.forEach((target) => {
      const rect = target.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        target.dataset.revealed = 'true';
        observer.unobserve(target);
      }
    });
  });
}
