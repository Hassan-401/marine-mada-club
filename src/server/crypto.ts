/**
 * Password hashing and token helpers on WebCrypto only, so the same code runs
 * in the Worker and in the Node seed script.
 *
 * Passwords: PBKDF2-SHA256, 100 000 iterations (the Workers runtime maximum),
 * 16-byte random salt. Stored as `pbkdf2$<iterations>$<salt b64>$<hash b64>`.
 * Tokens (sessions, invites): 32 random bytes, base64url. Only their SHA-256
 * is stored, so a database leak does not leak live sessions or links.
 */

const ITERATIONS = 100_000;
const enc = new TextEncoder();

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (bytes: Uint8Array) => b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(hash)}`;
}

/** Constant-time comparison of the derived key. */
export async function verifyPassword(password: string, stored: string | null | undefined) {
  const parts = stored?.split("$");
  if (!parts || parts.length !== 4 || parts[0] !== "pbkdf2") {
    // Still spend the time so "no password set" isn't distinguishable by timing.
    await derive(password, new Uint8Array(16), ITERATIONS);
    return false;
  }
  const expected = unb64(parts[3]);
  const actual = await derive(password, unb64(parts[2]), Number(parts[1]));
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(value));
  return b64url(new Uint8Array(digest));
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Opaque, non-sequential record id: newId("pl") → "pl_Kx7mQ2aV9tRb" */
export function newId(prefix: string, length = 12) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let s = "";
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return `${prefix}_${s}`;
}
