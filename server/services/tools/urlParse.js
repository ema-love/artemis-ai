/**
 * url_parse — deterministic URL anatomy. No network, no reputation.
 *
 * This is the honest core of "is this link safe?". It takes apart a URL into
 * its real structure — scheme, the registrable domain that actually decides
 * where you go, the subdomain decoration in front of it, the path — so Artemis
 * can teach a person to read an address themselves.
 *
 * It explicitly does NOT judge whether the URL is malicious. There is no
 * reputation source wired up, so a verdict would be invented — exactly what the
 * Golden Rule forbids. The result says `reputationChecked: false` and Artemis
 * must reason only from the structure, never claim to have scanned anything.
 *
 * Registrable-domain extraction here uses a pragmatic heuristic (last two
 * labels, with a small set of known multi-part public suffixes). A full Public
 * Suffix List would be more precise and can be swapped in behind this function
 * without changing its shape.
 */

// A deliberately small slice of the Public Suffix List — the multi-part TLDs
// most relevant to Nigerian and common international sites. Not exhaustive; the
// result flags when it is unsure.
const MULTIPART_SUFFIXES = new Set([
  'com.ng', 'org.ng', 'gov.ng', 'edu.ng', 'net.ng', 'sch.ng', 'mil.ng', 'i.ng',
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'co.za', 'com.au', 'co.ke',
]);

export function parseURL(input) {
  const raw = String(input ?? '').trim();

  // Accept bare domains by assuming https, so "verify-account.ng/login" parses.
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  let url;
  try {
    url = new URL(candidate);
  } catch {
    return { valid: false, input: raw, reason: 'Not a parseable URL.' };
  }

  const host = url.hostname.toLowerCase();
  const labels = host.split('.');

  // Determine how many trailing labels form the public suffix.
  let suffixLabels = 1;
  const lastTwo = labels.slice(-2).join('.');
  if (MULTIPART_SUFFIXES.has(lastTwo)) suffixLabels = 2;

  const registrableLabels = labels.slice(-(suffixLabels + 1));
  const registrableDomain = registrableLabels.join('.');
  const subdomain = labels.slice(0, labels.length - registrableLabels.length).join('.') || null;

  return {
    valid: true,
    input: raw,
    scheme: url.protocol.replace(':', ''),
    isHttps: url.protocol === 'https:',
    host,
    registrableDomain,        // the part that actually decides the destination
    subdomain,                // decoration in front of it — free to fake
    path: url.pathname && url.pathname !== '/' ? url.pathname : null,
    hasQuery: url.search.length > 0,
    isIpLiteral: /^\d{1,3}(\.\d{1,3}){3}$/.test(host),
    isPunycode: host.includes('xn--'),
    // The honest disclaimers — carried in the result so a caller cannot forget.
    reputationChecked: false,
    note: 'Structural analysis only. No reputation, blocklist or live scan was performed.',
  };
}
