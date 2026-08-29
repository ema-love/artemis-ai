/**
 * Express application assembly.
 *
 * Kept separate from server.js (which owns the listening socket) so the app
 * can be constructed and exercised by tests without binding a port.
 *
 * The middleware order is the security posture, top to bottom:
 *   helmet            secure headers before anything else runs
 *   cors              a controlled allowlist, default same-origin
 *   json (bounded)    a body-size cap, so a giant payload is rejected early
 *   api limiter       a general ceiling under the per-route limiters
 *   routes            each mounts its own stricter limiter and validation
 *   static            the built site, last, so it never shadows the API
 *   404 + errors      one shape for every failure
 */

import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { chatRouter } from './routes/chat.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { agentsRouter } from './routes/agents.js';
import { discoveriesRouter } from './routes/discoveries.js';
import { healthRouter } from './routes/health.js';
import { cookieParser } from './middleware/cookies.js';
import { attachUser } from './middleware/authMiddleware.js';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');

export function createApp() {
  const app = express();

  // Behind a proxy/load balancer, trust it so rate-limit sees real client IPs.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // -- Security headers ---------------------------------------------------
  // A CSP that matches how the site is actually built: same-origin scripts and
  // styles, self-hosted fonts, inline SVG. No external script or style origins,
  // because there are none — the fonts are local and nothing loads from a CDN.
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],   // inline style attrs on a few reveal elements
        imgSrc: ["'self'", 'data:'],               // grain texture is a data: URI
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],                    // fetch only talks to our own API
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],                // no embedding Artemis in a frame
      },
    },
    crossOriginEmbedderPolicy: false,              // not needed; would block the data: grain
  }));

  // -- CORS ---------------------------------------------------------------
  // Default is same-origin (the API and site share an origin), so no CORS
  // headers are emitted at all. An explicit allowlist opens specific origins.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && env.CORS_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });

  // -- Body parsing -------------------------------------------------------
  // A small cap: chat messages are short, and there are no uploads. This
  // rejects an oversized payload before it is buffered into memory.
  app.use(express.json({ limit: '32kb' }));

  // -- API ----------------------------------------------------------------
  const api = express.Router();
  api.use(apiLimiter);                 // general ceiling; routes add stricter ones

  // Cookies and session resolution are scoped to the API: page documents and
  // static assets do not read req.user (the pages hydrate via /api/auth/me),
  // so there is no reason to parse a cookie or touch the session store on an
  // image or font request. attachUser never rejects; route guards decide what
  // requires a signed-in user.
  api.use(cookieParser);
  api.use(attachUser);
  api.use('/health', healthRouter);
  api.use('/agents', agentsRouter);
  api.use('/auth', authRouter);
  api.use('/chat', chatRouter);
  api.use('/', discoveriesRouter);   // public, read-only Field Guide
  // Mounted last, at '/', so specific routers (health, agents, auth, chat)
  // match first and unknown paths fall through to the 404 handler. Each route
  // guards itself with requireAuth.
  api.use('/', dashboardRouter);
  app.use('/api', api);

  // -- Static site --------------------------------------------------------
  // Served after the API so a stray file can never shadow an endpoint. In
  // development this serves the source tree directly (no build step); a
  // production build (Phase 10) would point this at a bundled dist/.
  const staticOptions = { extensions: ['html'], index: false };
  app.use(express.static(join(ROOT, 'public'), staticOptions));
  app.use(express.static(join(ROOT, 'src'), staticOptions));

  // Page documents. Each entry point is a real HTML file so it paints without
  // running a router first (see the routing note in docs/ARCHITECTURE.md).
  app.get('/', (_req, res) => res.sendFile(join(ROOT, 'src', 'index.html')));
  app.get('/login', (_req, res) => res.sendFile(join(ROOT, 'src', 'pages', 'login', 'login.html')));
  app.get('/signup', (_req, res) => res.sendFile(join(ROOT, 'src', 'pages', 'signup', 'signup.html')));
  // /dashboard is a labelled placeholder in this phase — it proves the session
  // works end to end (greets the signed-in user, signs them out). The real
  // Command Centre is Phase 04. The client guards it; the API guards itself.
  app.get(/^\/dashboard(\/.*)?$/, (_req, res) => res.sendFile(join(ROOT, 'src', 'pages', 'dashboard', 'dashboard.html')));

  // -- Failures -----------------------------------------------------------
  app.use(notFoundHandler);
  app.use(errorHandler);

  logger.debug('Express application constructed', { intelligence: env.hasGeminiKey });
  return app;
}
