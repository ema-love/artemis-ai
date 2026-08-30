/**
 * Authenticated dashboard routes — the per-user data surface (MP06 §64).
 *
 * requireAuth is applied PER ROUTE, not as a blanket router-level middleware.
 * This router is mounted at '/', so a blanket guard would run for every /api
 * request that fell through to it — turning unknown paths into 401s and
 * intercepting /chat before its own router. Per-route guarding means this
 * router only ever touches the paths it actually defines; everything else
 * falls through to the 404 handler.
 */

import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  listConversations, getConversation, deleteConversation,
  listSaved, addSaved, removeSaved,
  getProfile, patchProfile,
  getSettings, patchSettings,
  getSecurityQuestions, postSecurityCheck,
  clearConversations, deleteAccount,
} from '../controllers/dashboardController.js';

export const dashboardRouter = Router();
const auth = requireAuth;

dashboardRouter.get('/conversations', auth, listConversations);
dashboardRouter.get('/conversations/:id', auth, getConversation);
dashboardRouter.delete('/conversations/:id', auth, deleteConversation);
dashboardRouter.delete('/conversations', auth, clearConversations);   // clear all

dashboardRouter.delete('/account', auth, deleteAccount);              // delete account

dashboardRouter.get('/saved', auth, listSaved);
dashboardRouter.post('/saved', auth, addSaved);
dashboardRouter.delete('/saved/:id', auth, removeSaved);

dashboardRouter.get('/profile', auth, getProfile);
dashboardRouter.patch('/profile', auth, patchProfile);

dashboardRouter.get('/settings', auth, getSettings);
dashboardRouter.patch('/settings', auth, patchSettings);

dashboardRouter.get('/security-health', auth, getSecurityQuestions);
dashboardRouter.post('/security-health', auth, postSecurityCheck);
