import { NextResponse } from "next/server";
import {
  checkPassword,
  checkTotp,
  isAuthConfigured,
  isTotpConfigured,
  startSession,
} from "@/lib/auth";

/**
 * In-memory lockout. A single studio owner signs in here, so a handful of
 * failures in a row almost always means someone guessing — slow them down.
 * Keyed by client IP; resets on success or after the cooldown passes.
 */
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;
const attempts = new Map<string, { count: number; until: number }>();

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

function lockedFor(ip: string): number {
  const record = attempts.get(ip);
  if (!record) return 0;
  if (record.count < MAX_ATTEMPTS) return 0;
  const remaining = record.until - Date.now();
  return remaining > 0 ? remaining : 0;
}

function recordFailure(ip: string) {
  const record = attempts.get(ip) ?? { count: 0, until: 0 };
  record.count += 1;
  record.until = Date.now() + LOCK_MS;
  attempts.set(ip, record);
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "No password is set. Add PORTFOLIO_MANAGER_PASSWORD to the site's environment variables.",
      },
      { status: 503 },
    );
  }

  const ip = clientIp(request);
  const lockMs = lockedFor(ip);
  if (lockMs > 0) {
    return NextResponse.json(
      {
        error: `Too many attempts. Wait ${Math.ceil(lockMs / 1000)} seconds and try again.`,
      },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  const code = typeof body?.code === "string" ? body.code : "";

  const passwordOk = checkPassword(password);
  const twoFactor = isTotpConfigured();
  const codeOk = twoFactor ? checkTotp(code) : true;

  if (!passwordOk || !codeOk) {
    recordFailure(ip);
    // Slow down guessing and keep the two failures indistinguishable in timing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    const message =
      passwordOk && twoFactor && !codeOk
        ? "That code isn't right. Check your authenticator app."
        : "That password isn't right.";
    return NextResponse.json({ error: message }, { status: 401 });
  }

  attempts.delete(ip);
  await startSession();
  return NextResponse.json({ ok: true });
}
