/**
 * Authentication routes.
 *
 *   POST /api/auth/signup   create an account, open a session
 *   POST /api/auth/login    verify credentials, open a session
 *   POST /api/auth/logout   revoke the session
 *   GET  /api/auth/me       who is signed in (or null)
 *
 * The write endpoints carry the strict auth rate limiter (brute-force
 * resistance) ahead of validation. /me is a cheap read and only needs the
 * general ceiling already applied at the /api mount.
 */

import { Router } from 'express';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateSignupRequest, validateLoginRequest } from '../middleware/validate.js';
import { postSignup, postLogin, postLogout, getMe } from '../controllers/authController.js';

export const authRouter = Router();

authRouter.post('/signup', authLimiter, validateSignupRequest, postSignup);
authRouter.post('/login', authLimiter, validateLoginRequest, postLogin);
authRouter.post('/logout', postLogout);
authRouter.get('/me', getMe);
authRouter.get('/session', getMe);   // MP06 §64 alias
