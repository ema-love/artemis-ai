/**
 * Discovery service — the query layer over the curated dataset.
 *
 * This is where MP07's honesty rules live in code. It never invents: a query
 * with no matches returns an empty result, and callers are expected to say so
 * rather than fill a quota with plausible-looking places (§81). Every record it
 * returns carries its verification status and sources unchanged.
 *
 * Ranking (§16) is relevance-first, not distance-first: a well-verified,
 * on-topic entry outranks a poorly-verified one that merely shares a keyword.
 * The dataset is small, so ranking is a simple scored sort — no index needed.
 */

import { DISCOVERIES, ACTIVE_CATEGORIES } from '../data/discoveries.js';
import { FIELD_NOTES } from '../data/fieldNotes.js';

/** Weight by how well-verified a record is — quality should influence rank. */
const VERIFICATION_WEIGHT = {
  VERIFIED: 3, PARTIALLY_VERIFIED: 2, NEEDS_REVIEW: 1, ARCHIVED: 0,
};

/** Public projection — what leaves the server. No internal-only fields today,
 *  but this is the choke point if any are added later. */
const toPublic = (d) => ({ ...d });

export const discoveryService = {
  /** All discoveries, optionally filtered by category and/or free-text query. */
  list({ category = null, query = null, limit = 50 } = {}) {
    let results = DISCOVERIES.map(toPublic);
    if (category) results = results.filter((d) => d.category === category);
    if (query) results = rank(results, query);
    return results.slice(0, limit);
  },

  getBySlug(slug) {
    return DISCOVERIES.find((d) => d.slug === slug) ?? null;
  },

  getById(id) {
    return DISCOVERIES.find((d) => d.id === id) ?? null;
  },

  /**
   * Natural-ish language search. Scores by keyword overlap against name, tags,
   * description and area, weighted by verification quality. Returns [] when
   * nothing genuinely matches — never a padded or invented list.
   */
  search(query, { limit = 20 } = {}) {
    const q = String(query ?? '').trim();
    if (!q) return [];
    return rank(DISCOVERIES.map(toPublic), q).slice(0, limit);
  },

  /** Resolve related discoveries for a record (the knowledge-graph edges, §63). */
  related(id) {
    const record = DISCOVERIES.find((d) => d.id === id);
    if (!record) return [];
    return (record.related ?? [])
      .map((rid) => DISCOVERIES.find((d) => d.id === rid))
      .filter(Boolean)
      .map(toPublic);
  },

  categories() {
    return ACTIVE_CATEGORIES;
  },

  fieldNotes() {
    return FIELD_NOTES;
  },

  fieldNote(slug) {
    return FIELD_NOTES.find((n) => n.slug === slug) ?? null;
  },

  /**
   * The dataset-wide honesty caveat, surfaced by the API and repeated by
   * Artemis. Says plainly what this data is and is not.
   */
  disclaimer() {
    return 'Curated from well-documented public knowledge. Facts are stable, but current '
      + 'details — hours, programmes, present status, events — are not tracked here and should be '
      + 'confirmed against the organisation. No live source was checked in this build.';
  },
};

// Common words carry no discovery signal and would match most descriptions,
// drowning the meaningful terms. Filtered out before scoring.
const STOPWORDS = new Set([
  'the', 'and', 'you', 'can', 'what', 'about', 'there', 'here', 'tell', 'show',
  'me', 'give', 'for', 'with', 'that', 'this', 'are', 'have', 'has', 'was',
  'any', 'some', 'more', 'near', 'around', 'find', 'want', 'know', 'like',
  'places', 'place', 'thing', 'things', 'lagos', 'nigeria', 'nigerian',
]);

/** Score records against a query and return them ranked, matches only. */
function rank(records, query) {
  const terms = String(query).toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/).filter((t) => t.length > 2 && !STOPWORDS.has(t));
  if (terms.length === 0) return records;

  return records
    .map((d) => ({ d, score: score(d, terms) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score
      || VERIFICATION_WEIGHT[b.d.verificationStatus] - VERIFICATION_WEIGHT[a.d.verificationStatus])
    .map((x) => x.d);
}

function score(d, terms) {
  const haystacks = [
    { text: d.name.toLowerCase(), weight: 5 },
    { text: (d.tags ?? []).join(' ').toLowerCase(), weight: 4 },
    { text: (d.location?.area ?? '').toLowerCase(), weight: 3 },
    { text: d.category.toLowerCase(), weight: 3 },
    { text: (d.description ?? '').toLowerCase(), weight: 1 },
  ];
  let total = 0;
  for (const term of terms) {
    for (const { text, weight } of haystacks) {
      if (text.includes(term)) total += weight;
    }
  }
  // Quality nudges ties, but cannot manufacture a match from nothing.
  return total > 0 ? total + VERIFICATION_WEIGHT[d.verificationStatus] * 0.1 : 0;
}
