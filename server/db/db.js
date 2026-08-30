/**
 * The database connection — one SQLite file, opened once.
 *
 * Uses Node's built-in node:sqlite, so persistence adds ZERO dependencies: no
 * Postgres server to run, no native better-sqlite3 build, no ORM. A single
 * file on disk, durable across restarts, with real SQL, foreign keys and
 * transactions. This is the honest minimal choice for this stage; the store
 * interfaces are unchanged, so moving to Postgres later would touch only this
 * module and the stores, not a single caller.
 *
 * The path is configurable (DATABASE_PATH). Tests use ':memory:' for isolation.
 * The schema is applied idempotently at open (CREATE TABLE IF NOT EXISTS), so
 * there is no separate migration step to forget.
 */

import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../lib/logger.js';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const SCHEMA_PATH = join(here, 'schema.sql');

let db = null;

/** Resolve the database path from the environment; default to data/artemis.db. */
function resolvePath() {
  const configured = process.env.DATABASE_PATH?.trim();
  if (!configured) return join(ROOT, 'data', 'artemis.db');
  if (configured === ':memory:') return ':memory:';
  return isAbsolute(configured) ? configured : join(ROOT, configured);
}

/** Open the connection (once) and apply the schema. Idempotent. */
export function getDb() {
  if (db) return db;

  const path = resolvePath();
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });

  db = new DatabaseSync(path);
  // Foreign keys are per-connection in SQLite and OFF by default — turn them on
  // before anything else, or the ownership cascades silently do nothing.
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(readFileSync(SCHEMA_PATH, 'utf8'));

  logger.info('Database ready', { path: path === ':memory:' ? ':memory:' : 'file' });
  return db;
}

/** Close the connection (graceful shutdown, tests). */
export function closeDb() {
  if (db) { db.close(); db = null; }
}

/**
 * Run a function inside a transaction. Either everything commits or nothing
 * does — used where two writes must not half-apply (e.g. recording a message
 * and bumping the conversation's timestamp).
 */
export function transaction(fn) {
  const database = getDb();
  database.exec('BEGIN');
  try {
    const result = fn(database);
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Test helper: wipe every table. Order respects foreign keys. */
export function _resetDb() {
  const database = getDb();
  for (const table of ['messages', 'conversations', 'saved_items', 'sessions', 'users']) {
    database.exec(`DELETE FROM ${table}`);
  }
}
