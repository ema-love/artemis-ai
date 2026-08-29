/**
 * Public Field Guide API (MP07 §87). Read-only, rate-limited by the general
 * /api limiter already applied at the mount. No admin/curation endpoints are
 * exposed here — they would live under a separate authenticated /api/admin
 * surface (§90), which this build does not ship.
 *
 * The discovery detail route uses a wildcard because slugs are path-shaped
 * ("lagos/yaba"); it is registered after the fixed routes so /search and
 * /field-notes match first.
 */

import { Router } from 'express';
import {
  listDiscoveries, getDiscovery, searchDiscoveries, listFieldNotes, listCategories,
} from '../controllers/discoveryController.js';

export const discoveriesRouter = Router();

discoveriesRouter.get('/discoveries/search', searchDiscoveries);
discoveriesRouter.get('/discoveries', listDiscoveries);
discoveriesRouter.get('/field-notes', listFieldNotes);
discoveriesRouter.get('/categories', listCategories);
// Wildcard slug last (e.g. /discoveries/lagos/yaba).
discoveriesRouter.get('/discoveries/*slug', getDiscovery);   // Express 5 named wildcard
