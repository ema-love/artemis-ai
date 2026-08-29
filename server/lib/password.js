/**
 * Password hashing — real, and dependency-free.
 *
 * Uses scrypt from node:crypto. scrypt is a deliberately slow, memory-hard KDF
 * designed for exactly this: it makes an offline guessing attack against a
 * stolen hash expensive. argon2id is the modern first choice, but it needs a
 * native dependency; scrypt is in the standard library and is a genuinely
 * sound choice, so Artemis ships no crypto dependency at all.
 *
 * Every hash is self-describing: the algorithm, its parameters and the salt
 * are stored alongside the digest, so the work factor can be raised later
 * without invalidating existing hashes (an old hash still verifies against its
 * own recorded parameters).
 *
 *   Stored form:  scrypt$N$r$p$<salt-b64>$<hash-b64>
 *
 * Nothing here is a mock. The only thing Phase 08 changes is WHERE the
 * resulting string is stored, not how it is produced.
 */

import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

// Work factors. N is the CPU/memory cost; 2^15 is a reasonable interactive
// target on modern hardware. These are recorded in each hash, so raising them
// only affects newly created passwords.
const PARAMS = { N: 2 ** 15, r: 8, p: 1, keylen: 64, saltBytes: 16 };

export async function hashPassword(plain) {
  const salt = randomBytes(PARAMS.saltBytes);
  const derived = await scryptAsync(plain, salt, PARAMS.keylen, {
    N: PARAMS.N, r: PARAMS.r, p: PARAMS.p,
    // scrypt's default maxmem is too small for N=2^15; size it to the params.
    maxmem: 256 * PARAMS.N * PARAMS.r,
  });
  return [
    'scrypt', PARAMS.N, PARAMS.r, PARAMS.p,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$');
}

/**
 * Verify a plaintext against a stored hash.
 *
 * The comparison is constant-time (timingSafeEqual), so a caller cannot learn
 * how much of a guess was correct by measuring how long verification took.
 * Any malformed stored value returns false rather than throwing — a corrupt
 * record must fail closed, never crash the login path.
 */
export async function verifyPassword(plain, stored) {
  try {
    const [scheme, N, r, p, saltB64, hashB64] = String(stored).split('$');
    if (scheme !== 'scrypt') return false;

    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(hashB64, 'base64');
    const derived = await scryptAsync(plain, salt, expected.length, {
      N: Number(N), r: Number(r), p: Number(p),
      maxmem: 256 * Number(N) * Number(r),
    });

    // timingSafeEqual requires equal lengths; guard first.
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
