import { createHmac, timingSafeEqual } from "crypto";

/**
 * Time-based one-time passwords (RFC 6238), implemented with Node's crypto so
 * the portfolio manager needs no extra dependency. Used as the second factor
 * on top of the password: the studio owner scans the secret once into an
 * authenticator app (Google Authenticator, 1Password, …) and types the current
 * six-digit code when signing in.
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Decode an RFC 4648 base32 string (the format authenticator apps expect). */
function base32Decode(input: string): Buffer {
  const clean = input
    .replace(/=+$/g, "")
    .replace(/\s+/g, "")
    .toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) continue;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** One HOTP value (RFC 4226) for a given counter. */
function hotp(secret: Buffer, counter: number): string {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", secret).update(buffer).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return (binary % 1_000_000).toString().padStart(6, "0");
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

/**
 * Verify a six-digit code against a base32 secret. Accepts the current 30s
 * step and one step either side, to tolerate clock drift.
 */
export function verifyTotp(
  code: string,
  secretBase32: string,
  opts: { window?: number; step?: number; now?: number } = {},
): boolean {
  const digits = (code ?? "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(digits)) return false;

  const secret = base32Decode(secretBase32);
  if (secret.length === 0) return false;

  const step = opts.step ?? 30;
  const window = opts.window ?? 1;
  const now = opts.now ?? Date.now();
  const counter = Math.floor(now / 1000 / step);

  for (let offset = -window; offset <= window; offset++) {
    if (safeEqual(hotp(secret, counter + offset), digits)) return true;
  }
  return false;
}
