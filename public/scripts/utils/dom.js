/**
 * Tiny DOM helpers. Deliberately not a library — these exist so modules read
 * clearly, nothing more.
 */

export const qs  = (selector, scope = document) => scope.querySelector(selector);
export const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

/** Build an element from a tag, an attribute map and children. */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('--')) node.style.setProperty(key, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) {
    if (child) node.append(child);
  }
  return node;
}

/**
 * Mount trusted, module-authored SVG markup into a host element.
 * Only ever called with string literals defined in this codebase — never with
 * anything that originates from a user, a URL or a network response.
 */
export function mountSVG(host, markup) {
  if (!host) return null;
  host.innerHTML = markup;
  host.dataset.mounted = 'true';
  return host.firstElementChild;
}

/** Polar helper shared by the radar and the diagrams. 0deg points north. */
export function polar(cx, cy, radius, degrees) {
  const rad = (degrees - 90) * (Math.PI / 180);
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

export const round = (n, places = 2) => Number(n.toFixed(places));
