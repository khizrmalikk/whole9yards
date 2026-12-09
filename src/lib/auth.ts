import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Password login for the portfolio manager.
 *
 * The password lives in PORTFOLIO_MANAGER_PASSWORD and is only ever checked
 * on the server. A successful login sets a signed, httpOnly cookie. Changing
 * the password signs everyone out, because it is also the signing key.
 */

const COOKIE = "w9y_studio";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // two weeks

function secret() {
  return process.env.PORTFOLIO_MANAGER_PASSWORD ?? "";
}

export function isAuthConfigured() {
  return secret().length > 0;
}

function sign(expires: number) {
  return createHmac("sha256", secret()).update(`studio.${expires}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

export function checkPassword(input: string) {
  if (!isAuthConfigured()) return false;
  // Hash both sides so the comparison is constant-time whatever the lengths.
  const digest = (value: string) => createHash("sha256").update(value).digest("hex");
  return safeEqual(digest(input), digest(secret()));
}

export async function startSession() {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAuthenticated() {
  if (!isAuthConfigured()) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expiresRaw, signature] = value.split(".");
  const expires = Number(expiresRaw);
  if (!signature || !Number.isFinite(expires) || expires < Date.now()) return false;
  return safeEqual(signature, sign(expires));
}
