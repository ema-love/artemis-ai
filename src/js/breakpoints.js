/**
 * Reads the breakpoint tokens out of tokens.css so JS and CSS can never drift
 * apart. Media queries cannot consume custom properties, but JS can.
 */

const readToken = (name, fallback) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value ? parseInt(value, 10) : fallback;
};

export const BREAKPOINTS = {
  sm: readToken('--bp-sm', 480),
  md: readToken('--bp-md', 768),
  lg: readToken('--bp-lg', 1024),
  xl: readToken('--bp-xl', 1280),
};

export const above = (name) => window.matchMedia(`(min-width: ${BREAKPOINTS[name]}px)`).matches;
export const below = (name) => !above(name);
