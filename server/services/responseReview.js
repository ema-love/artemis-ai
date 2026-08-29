/**
 * Response review — the lightweight post-generation check.
 *
 * Runs after the model, before the reply goes back to the user. It is a safety
 * net, not a second model: a few cheap, high-value checks that catch the
 * failure modes that matter most for trust.
 *
 * The most important one is TOOL TRUTHFULNESS. If the reply claims Artemis
 * scanned, searched, or checked something live, but no such tool actually ran,
 * that is the exact dishonesty the Golden Rule forbids — and the model does it
 * occasionally no matter how the instruction is worded. Here we can catch it
 * against the ground truth of what actually executed, and append a correction.
 *
 * The review never silently rewrites meaning. It appends a clarifying note when
 * needed and flags the response for telemetry; it does not regenerate (that
 * would cost a second call for a rare event). A future phase can escalate a
 * failed review to a regeneration if it proves worthwhile.
 */

/** Phrases that assert a live capability was used. */
const LIVE_CLAIM_PATTERNS = [
  /\bi (scanned|checked|looked up|searched|visited|browsed|verified|queried|ran a (scan|check))\b/i,
  /\bi (just )?(searched|googled|checked online|looked online)\b/i,
  /\baccording to (my|a) (live|real-time|current) (search|scan|check)\b/i,
  /\bi (accessed|consulted) (google maps|the web|a database)\b/i,
];

/**
 * @param {object} input
 * @param {string} input.text               the model's reply
 * @param {string[]} input.toolsUsed        tool names that actually ran
 * @param {boolean} input.grounded          whether live search actually happened
 * @returns {{ text, flags: string[] }}
 */
export function review({ text, toolsUsed = [], grounded = false }) {
  const flags = [];
  let out = String(text ?? '').trim();

  if (!out) {
    // The Gemini service already guards empty completions, but defend anyway.
    flags.push('empty');
    return { text: 'Something interrupted the signal. Try that again.', flags };
  }

  // Tool truthfulness: a live claim with no live tool behind it.
  const claimsLive = LIVE_CLAIM_PATTERNS.some((re) => re.test(out));
  const didSomethingLive = grounded;   // only web search is "live"; url_parse/discovery are local/curated
  if (claimsLive && !didSomethingLive) {
    flags.push('unbacked-live-claim');
    out += '\n\n_(To be clear: I answered from what I already know — I wasn\'t able '
      + 'to run a live search or scan just now, so anything time-sensitive is worth '
      + 'verifying against a current source.)_';
  }

  // A response that leaked something obviously secret-shaped back to the user.
  if (/\bAIza[0-9A-Za-z_-]{20,}\b/.test(out)) {
    flags.push('leaked-key-shape');
    out = out.replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[redacted]');
  }

  return { text: out, flags };
}
