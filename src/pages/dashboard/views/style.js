/**
 * Inject a component stylesheet once. Views load their own component CSS on
 * demand (chat, field guide, etc.) rather than the shell linking everything up
 * front, so a view's styles arrive only when it is first opened.
 */
const loaded = new Set();

export function ensureStyle(href) {
  if (loaded.has(href)) return;
  loaded.add(href);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}
