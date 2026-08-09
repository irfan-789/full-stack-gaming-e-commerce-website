"use client";
// ============================================================
// GameVerse Store — toast notifications (context + renderer)
// ============================================================
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
type Toast = { id: number; type: ToastType; message: string };

const ToastCtx = createContext<{ push: (type: ToastType, message: string) => void }>({
  push: () => {},
});

export function useToast() {
  return useContext(ToastCtx);
}

const META: Record<ToastType, { border: string; text: string; icon: ReactNode }> = {
  success: {
    border: "border-l-mint",
    text: "text-mint",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  error: {
    border: "border-l-flare",
    text: "text-flare",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
      </svg>
    ),
  },
  info: {
    border: "border-l-neon",
    text: "text-neon",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5m0-8h.01" strokeLinecap="round" />
      </svg>
    ),
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(1);

  const remove = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (type: ToastType, message: string) => {
      const id = idRef.current++;
      setToasts((t) => [...t.slice(-3), { id, type, message }]);
      setTimeout(() => remove(id), 3800);
    },
    [remove]
  );

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[120] flex w-[min(92vw,360px)] flex-col gap-2">
        {toasts.map((t) => {
          const m = META[t.type];
          return (
            <div
              key={t.id}
              role="status"
              className={cx(
                "pointer-events-auto card-glass animate-toast-in flex items-start gap-3 border-l-2 px-4 py-3 chamfer-sm",
                m.border
              )}
            >
              <span className={cx("mt-0.5 shrink-0", m.text)}>{m.icon}</span>
              <p className="flex-1 text-sm leading-snug text-ink">{t.message}</p>
              <button
                onClick={() => remove(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 cursor-pointer text-dim transition-colors hover:text-ink"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
