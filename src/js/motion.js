/**
 * Single source of truth for motion preference.
 *
 * CSS handles the visual side of prefers-reduced-motion; this module lets JS
 * make the matching structural decisions (skip observers, avoid smooth
 * scrolling) and react if the user changes the setting mid-session.
 */

const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export const prefersReducedMotion = () => query.matches;

export function onMotionPreferenceChange(handler) {
  query.addEventListener('change', (event) => handler(event.matches));
}

/** Scroll behaviour that honours the preference. */
export const scrollBehavior = () => (query.matches ? 'auto' : 'smooth');
