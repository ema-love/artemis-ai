/**
 * Discovery controllers — the public Field Guide API (MP07 §87–88).
 *
 * Read-only and public: no user data, no mutation. Public users cannot modify
 * discovery records (§89) — there is simply no write path here. Inputs are
 * validated and bounded; the dataset caveat rides along on list/search
 * responses so a client can surface it.
 */

import { discoveryService } from '../services/discoveryService.js';
import { badRequest, notFound } from '../lib/AppError.js';
import { CATEGORY } from '../data/discoveries.js';

const VALID_CATEGORIES = new Set(Object.values(CATEGORY));

export function listDiscoveries(req, res, next) {
  const category = req.query.category ? String(req.query.category).toUpperCase() : null;
  if (category && !VALID_CATEGORIES.has(category)) {
    return next(badRequest('Unknown category.'));
  }
  const query = req.query.q ? String(req.query.q).slice(0, 120) : null;
  res.json({
    discoveries: discoveryService.list({ category, query }),
    categories: discoveryService.categories(),
    disclaimer: discoveryService.disclaimer(),
  });
}

export function getDiscovery(req, res, next) {
  // Slugs are path-shaped ("lagos/yaba"); the named wildcard captures the
  // remainder as an array of segments in Express 5.
  const parts = req.params.slug;
  const slug = (Array.isArray(parts) ? parts.join('/') : String(parts ?? '')).replace(/^\/+|\/+$/g, '');
  const discovery = discoveryService.getBySlug(slug);
  if (!discovery) return next(notFound('That discovery is not in the field guide.'));
  res.json({
    discovery,
    related: discoveryService.related(discovery.id),
    disclaimer: discoveryService.disclaimer(),
  });
}

export function searchDiscoveries(req, res, next) {
  const q = req.query.q ? String(req.query.q).slice(0, 120) : '';
  if (!q.trim()) return next(badRequest('A search query is required.'));
  const results = discoveryService.search(q);
  res.json({
    query: q,
    results,
    // The honest empty answer (§74, §81): say when nothing matched rather than pad.
    empty: results.length === 0,
    disclaimer: discoveryService.disclaimer(),
  });
}

export function listFieldNotes(_req, res) {
  res.json({ fieldNotes: discoveryService.fieldNotes() });
}

export function listCategories(_req, res) {
  res.json({ categories: discoveryService.categories() });
}
