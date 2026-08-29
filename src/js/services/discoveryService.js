/**
 * Discovery data — Lagos places, field notes, science.
 *
 * The point of this abstraction is the *shape*, not today's source. Right now
 * the data is a curated module bundled with the page; later it may come from a
 * database, a CMS, or a verified external API. Callers ask this service and
 * never learn which, so swapping the source touches one file.
 *
 * ── DATA TRUST ────────────────────────────────────────────────────────────
 * Every record carries provenance, because Artemis must be able to tell a
 * verified fact from prototype content — and so must the person reading it:
 *
 *   verified     true only when the value was checked against a named source
 *   source       where it came from; null when nothing was checked
 *   lastUpdated  ISO date of that check
 *   confidence   'high' | 'medium' | 'low'
 *
 * Nothing in the UI may present an unverified record as authoritative. A
 * record with `verified: false` must be visibly labelled wherever it appears.
 */

import { DISTRICTS } from '../../data/districts.js';

/** Provenance for the district set: coordinates checked, geometry not. */
const DISTRICT_PROVENANCE = {
  verified: true,
  source: 'Approximate district centre coordinates, manually compiled',
  lastUpdated: '2026-08-29',
  confidence: 'medium',
  // Said plainly because the map *looks* like a map:
  caveat: 'Coordinates are approximate district centres. The map drawing is '
        + 'an abstract diagram and is not to scale.',
};

const withProvenance = (record, provenance) => ({ ...record, meta: { ...provenance } });

export const discoveryService = {
  /** Lagos districts shown on the technology map. */
  async getPlaces() {
    return DISTRICTS.map((district) => withProvenance(district, DISTRICT_PROVENANCE));
  },

  async getPlace(id) {
    const places = await this.getPlaces();
    return places.find((place) => place.id === id) ?? null;
  },

  /**
   * NOT IMPLEMENTED — Phase 08.
   * Field notes are authored content and currently live in the landing page
   * markup. They move here when there is somewhere to author them.
   */
  async getFieldNotes() {
    throw new Error('discoveryService.getFieldNotes is not implemented (Phase 08).');
  },

  /** NOT IMPLEMENTED — Phase 08. */
  async getScienceFacts() {
    throw new Error('discoveryService.getScienceFacts is not implemented (Phase 08).');
  },

  /** NOT IMPLEMENTED — Phase 08. Requires a user and persistence. */
  async getSaved() {
    throw new Error('discoveryService.getSaved is not implemented (Phase 08).');
  },
};
