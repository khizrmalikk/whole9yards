"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Fetch helper                                                               */
/* -------------------------------------------------------------------------- */

/** JSON request that throws an Error carrying the server's own message. */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || "Something went wrong. Try again.");
  }
  return data as T;
}

/* -------------------------------------------------------------------------- */
/* Toasts                                                                     */
/* -------------------------------------------------------------------------- */

type Toast = { id: number; message: string; tone: "ok" | "error" };
const ToastContext = createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const push = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const id = nextId.current++;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    setTimeout(
      () => setToasts((current) => current.filter((toast) => toast.id !== id)),
      tone === "error" ? 6000 : 3200,
    );
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-20 z-[120] flex flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              role="status"
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                "pointer-events-auto flex max-w-md items-center gap-3 rounded-full py-3 pr-6 pl-5 text-[0.95rem] shadow-[0_12px_40px_rgba(27,26,23,0.25)]",
                toast.tone === "error" ? "bg-[#8f2f1c] text-white" : "bg-ink text-chalk",
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  toast.tone === "error" ? "bg-white" : "bg-lamp",
                )}
              />
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Confirm dialog                                                             */
/* -------------------------------------------------------------------------- */

export type ConfirmRequest = {
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
};

export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest | null;
  onClose: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!request) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, onClose]);

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-night/45 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-body"
            className="w-full max-w-md rounded-2xl bg-white p-7 shadow-[0_30px_90px_rgba(27,26,23,0.35)]"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-2xl font-light tracking-[-0.02em]">
              {request.title}
            </h2>
            <p id="confirm-body" className="mt-3 text-smoke">
              {request.body}
            </p>
            <div className="mt-7 flex justify-end gap-2.5">
              <button
                ref={cancelRef}
                type="button"
                onClick={onClose}
                className={buttonStyles("ghost")}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  request.onConfirm();
                  onClose();
                }}
                className={buttonStyles(request.destructive ? "danger" : "primary")}
              >
                {request.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* Small shared styles                                                        */
/* -------------------------------------------------------------------------- */

export function buttonStyles(variant: "primary" | "ghost" | "danger" | "quiet" = "primary") {
  return cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[0.95rem] font-medium whitespace-nowrap transition-colors duration-200 disabled:opacity-45",
    variant === "primary" && "bg-ink text-chalk hover:bg-walnut",
    variant === "ghost" && "border border-ink/15 bg-white text-ink hover:border-ink/45",
    variant === "danger" && "bg-[#8f2f1c] text-white hover:bg-[#742415]",
    variant === "quiet" && "text-smoke hover:bg-ink/5 hover:text-ink",
  );
}

export const inputStyles =
  "h-12 w-full rounded-xl border border-ink/15 bg-white px-4 text-[1rem] outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-smoke/55 focus:border-ink/60 focus:shadow-[0_0_0_4px_rgba(194,146,74,0.18)]";

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[0.9rem] font-medium">
          {label}
        </label>
        {hint && <span className="text-[0.8rem] text-smoke">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
