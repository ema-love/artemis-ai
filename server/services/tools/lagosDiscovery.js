/**
 * lagos_discovery — lookup over Artemis's curated Field Guide dataset.
 *
 * CURATED knowledge, not live. It searches the verified discovery records for
 * places, institutions and concepts the message mentions, and returns them WITH
 * their provenance (verification status, sources, currency caveat) so the
 * orchestrator can pass that straight to the model. Artemis then cites what she
 * has on file and repeats the caveat, rather than implying a live directory
 * lookup — and when nothing matches, she gets an empty result and must say so
 * instead of inventing a place (MP07 §51–53, §81).
 */

import { discoveryService } from '../discoveryService.js';

/**
 * Find discoveries relevant to a message. Returns a compact, model-friendly
 * shape carrying just enough for a grounded, cited answer.
 */
export function lookupDiscoveries(message) {
  const text = String(message ?? '');
  const hits = discoveryService.search(text, { limit: 4 });
  return hits.map((d) => ({
    name: d.name,
    category: d.category,
    area: d.location?.area ?? d.location?.city ?? null,
    coordinates: d.coordinates,
    summary: d.description,
    whyItMatters: d.whyItMatters ?? null,
    verificationStatus: d.verificationStatus,
    currency: d.currency,
    sources: (d.sources ?? []).map((s) => ({ title: s.title, publisher: s.publisher ?? null, type: s.type })),
  }));
}

/** Kept for the old districts-based call sites; delegates to the dataset now. */
export { lookupDiscoveries as lookupDistricts };
