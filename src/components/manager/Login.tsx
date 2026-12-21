"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useAnimationControls } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark, Wordmark } from "@/components/site/Logo";
import { api, buttonStyles, inputStyles } from "@/components/manager/ui";
import { cn } from "@/lib/utils";

export function Login({ configured, twoFactor }: { configured: boolean; twoFactor: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shake = useAnimationControls();

  const codeReady = !twoFactor || code.length === 6;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password || !codeReady || busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ password, code }),
      });
      router.refresh();
    } catch (caught) {
      setError((caught as Error).message);
      shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-night lg:block">
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.12 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <Image
            src="/bgs/UC_06123.JPG"
            alt=""
            fill
            priority
            sizes="50vw"
            className="object-cover"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-night/30" />
        <Wordmark className="absolute bottom-10 left-10 h-auto w-[62%] text-chalk" />
      </div>

      <div className="flex flex-col justify-between px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Back to the site">
          <LogoMark className="h-7 w-auto" />
        </Link>

        <motion.form onSubmit={submit} animate={shake} className="mx-auto w-full max-w-sm">
          <h1 className="text-5xl font-light tracking-[-0.035em]">Portfolio manager</h1>
          <p className="mt-3 text-smoke">
            Sign in to add projects, upload photos and choose what the site shows.
          </p>

          {!configured && (
            <p className="mt-6 rounded-xl border border-lamp/50 bg-lamp/10 p-4 text-[0.95rem]">
              No password is set yet. Add{" "}
              <code className="font-medium">PORTFOLIO_MANAGER_PASSWORD</code> to the site&apos;s
              environment variables, then reload.
            </p>
          )}

          <label htmlFor="password" className="mt-8 mb-1.5 block text-[0.9rem] font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={visible ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              autoFocus
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "password-error" : undefined}
              className={cn(inputStyles, "pr-12", error && "border-[#8f2f1c]")}
            />
            <button
              type="button"
              onClick={() => setVisible((value) => !value)}
              aria-label={visible ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-smoke hover:bg-ink/5 hover:text-ink"
            >
              {visible ? (
                <EyeOff size={18} strokeWidth={1.5} />
              ) : (
                <Eye size={18} strokeWidth={1.5} />
              )}
            </button>
          </div>
          {error && (
            <p id="password-error" role="alert" className="mt-2 text-[0.9rem] text-[#8f2f1c]">
              {error}
            </p>
          )}

          {twoFactor && (
            <>
              <label htmlFor="code" className="mt-6 mb-1.5 block text-[0.9rem] font-medium">
                Authenticator code
              </label>
              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                className={cn(inputStyles, "tracking-[0.3em]")}
              />
              <p className="mt-1.5 text-[0.8rem] text-smoke">
                From your authenticator app (Google Authenticator, 1Password, …).
              </p>
            </>
          )}

          <button
            type="submit"
            disabled={busy || !password || !codeReady}
            className={cn(buttonStyles("primary"), "mt-5 h-12 w-full")}
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </motion.form>

        <p className="text-[0.85rem] text-smoke">The Whole 9 Yards, studio access only.</p>
      </div>
    </div>
  );
}
