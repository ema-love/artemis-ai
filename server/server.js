/**
 * Server entry point.
 *
 * The only file that binds a port. It validates configuration first — so a
 * misconfigured production deploy fails at boot with a clear message rather
 * than on the first request — then starts listening and wires up graceful
 * shutdown.
 */

import { createApp } from './app.js';
import { env, validateEnv } from './config/env.js';
import { logger } from './lib/logger.js';
import { getDb, closeDb } from './db/db.js';

validateEnv();   // warns in development, throws in production
getDb();         // open the database and apply the schema before serving

const app = createApp();
const server = app.listen(env.PORT, env.HOST, () => {
  logger.info('Artemis is listening', {
    url: `http://${env.HOST === '0.0.0.0' ? 'localhost' : env.HOST}:${env.PORT}`,
    env: env.NODE_ENV,
    intelligence: env.hasGeminiKey ? 'connected' : 'not configured (chat will return AI_UNAVAILABLE)',
  });
});

// A crash should be loud and fatal, not silently limp along in a bad state.
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) });
});

// Close the socket cleanly on a supervisor's stop signal.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    logger.info(`Received ${signal}, shutting down`);
    server.close(() => { closeDb(); process.exit(0); });
    // If connections do not drain promptly, force the exit.
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
