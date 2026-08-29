/**
 * lagos_discovery — lookup over Artemis's curated Lagos data.
 *
 * This is CURATED knowledge, not live. Every record it returns carries its
 * provenance (verified flag, source, date), and the orchestrator passes that
 * straight through so Artemis can say "here is what I have on file" rather than
 * implying a live directory lookup. The data currently comes from the same
 * district set the map uses; a real places database swaps in behind this
 * function without changing its shape.
 */

import { DISTRICTS } from '../../../src/data/districts.js';

const PROVENANCE = {
  verified: true,
  source: 'Curated district reference (approximate centre coordinates)',
  lastUpdated: '2026-08-29',
  confidence: 'medium',
  caveat: 'Curated, not live. Coordinates are approximate district centres; '
        + 'hours, current tenants and events are not tracked here.',
};

/** Find districts a message mentions by name. Returns [] when none match. */
export function lookupDistricts(message) {
  const text = String(message ?? '').toLowerCase();
  const hits = DISTRICTS.filter((d) => text.includes(d.name.toLowerCase())
    || (d.id === 'lagos-lagoon' && text.includes('lagoon'))
    || (d.id === 'victoria-island' && /\bvi\b/.test(text)));
  return hits.map((d) => ({
    id: d.id,
    name: d.name,
    tag: d.tag,
    description: d.body,
    coordinates: d.coords,
    meta: PROVENANCE,
  }));
}

export const KNOWN_DISTRICTS = DISTRICTS.map((d) => d.name);
