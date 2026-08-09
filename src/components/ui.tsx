"use client";
// ============================================================
// GameVerse Store — shared UI kit
// Inline SVG icon set · star ratings · scroll reveal · misc
// ============================================================
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx, STATUS_META } from "@/lib/utils";

/* ---------------- Icon set (stroke-based, 24px) ---------------- */
const PATHS: Record<string, ReactNode> = {
  gamepad: (
    <>
      <path d="M6 12h4m-2-2v4M15 11h.01M18 13h.01" strokeLinecap="round" />
      <path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 3.8L1 14.6A2.6 2.6 0 0 0 5.3 17l1.8-1.9h9.8l1.8 1.9a2.6 2.6 0 0 0 4.3-2.4l-1.1-5.8A4.7 4.7 0 0 0 17.3 5Z" strokeLinejoin="round" />
    </>
  ),
  crosshair: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v4m0 12v4M2 12h4m12 0h4" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  swords: (
    <path d="M3 3l7 7m8.5-6.5L21 3v3.5L9.5 18M3 3v3.5L14.5 18M15 21l6-6M9 21l-6-6m11.5-.5L18 18m-12-3l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  flag: (
    <path d="M5 21V4m0 0h13l-2.5 4L18 12H5" strokeLinecap="round" strokeLinejoin="round" />
  ),
  trophy: (
    <path d="M8 4h8v6a4 4 0 0 1-8 0V4Zm-3 2h3m11 0h-3m-9 0v2a3 3 0 0 1-3-2m15 0a3 3 0 0 1-3 2m-4 8v-4m0 4h-3m3 0h3m-7 3h8" strokeLinecap="round" strokeLinejoin="round" />
  ),
  skull: (
    <path d="M12 3a8 8 0 0 0-8 8c0 2.9 1.6 5.4 4 6.8V21h8v-3.2c2.4-1.4 4-3.9 4-6.8a8 8 0 0 0-8-8Zm-3.5 8.5a1.5 1.5 0 1 1 0 .01m7-0.01a1.5 1.5 0 1 1 0 .01M12 15l-1 2h2l-1-2Z" strokeLinecap="round" strokeLinejoin="round" />
  ),
  cart: (
    <path d="M3 4h2l2.6 12.4a1.6 1.6 0 0 0 1.6 1.3h7.7a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6M9.5 21a1 1 0 1 0 0-.01m8 0a1 1 0 1 0 0-.01" strokeLinecap="round" strokeLinejoin="round" />
  ),
  heart: (
    <path d="M12 20.5S4 15.5 4 9.9A4.4 4.4 0 0 1 8.4 5.5c1.6 0 3 .9 3.6 2.2.6-1.3 2-2.2 3.6-2.2a4.4 4.4 0 0 1 4.4 4.4c0 5.6-8 10.6-8 10.6Z" strokeLinejoin="round" />
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" strokeLinecap="round" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" strokeLinecap="round" />
    </>
  ),
  trash: (
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0-.8 12.1a2 2 0 0 1-2 1.9H8.8a2 2 0 0 1-2-1.9L6 7m4 4v6m4-6v6" strokeLinecap="round" strokeLinejoin="round" />
  ),
  plus: <path d="M12 5v14M5 12h14" strokeLinecap="round" />,
  minus: <path d="M5 12h14" strokeLinecap="round" />,
  check: <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />,
  x: <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />,
  chevron: <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />,
  logout: (
    <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3m7-4 4-4-4-4m4 4H10" strokeLinecap="round" strokeLinejoin="round" />
  ),
  dash: (
    <path d="M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 7h7v9h-7v-9Zm-9 3h7v6H4v-6Z" strokeLinejoin="round" />
  ),
  box: (
    <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Zm0 9L4 7m8 5 8-5m-8 5v9" strokeLinejoin="round" />
  ),
  shield: (
    <path d="M12 3 5 6v6c0 4.4 3 8.4 7 9 4-.6 7-4.6 7-9V6l-7-3Zm-3 9 2.2 2.2L15.5 10" strokeLinecap="round" strokeLinejoin="round" />
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  phone: (
    <path d="M5 4h4l1.5 4.5-2.2 1.6a12.5 12.5 0 0 0 5.6 5.6l1.6-2.2L20 15v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4Z" strokeLinejoin="round" />
  ),
  discord: (
    <path d="M8.5 5.5C10 5.2 11 5.2 12 5.2s2 0 3.5.3c0 0 4 .5 5.5 4 0 0 1 3.5.5 8 0 0-2 2.5-5.5 2.6l-.8-1.6c2-.6 3-1.6 3-1.6-2.5 1.6-5 1.7-5.7 1.7s-3.2-.1-5.7-1.7c0 0 1 1 3 1.6l-.8 1.6C5.5 18 3.5 15.5 3.5 15.5c-.5-4.5.5-8 .5-8 1.5-3.5 5.5-4 5.5-4ZM9.5 12.7a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Zm5 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z" strokeLinejoin="round" />
  ),
  twitch: <path d="M4 4h16v10l-4 4h-4l-3 3v-3H4V4Zm6 4v5m5-5v5" strokeLinecap="round" strokeLinejoin="round" />,
  youtube: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="m10 9.5 5 2.5-5 2.5v-5Z" strokeLinejoin="round" />
    </>
  ),
  xsocial: <path d="M4 4l16 16M20 4 4 20" strokeLinecap="round" />,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" strokeLinejoin="round" />,
  download: <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" strokeLinecap="round" strokeLinejoin="round" />,
  spark: <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z" strokeLinejoin="round" />,
  eye: (
    <>
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
};

export function Icon({
  name,
  className,
  filled = false,
}: {
  name: keyof typeof PATHS | string;
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cx("h-5 w-5", className)}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.8}
      aria-hidden
    >
      {PATHS[name] ?? PATHS.gamepad}
    </svg>
  );
}

/* ---------------- Star rating ---------------- */
export function Stars({ rating, className, size = "h-4 w-4" }: { rating: number; className?: string; size?: string }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  const row = (color: string) => (
    <div className={cx("flex gap-0.5", color)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={size} fill="currentColor" aria-hidden>
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9 2.9-6Z" />
        </svg>
      ))}
    </div>
  );
  return (
    <div className={cx("star-row relative inline-block", className)} aria-label={`${rating} out of 5 stars`}>
      {row("text-edge")}
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row("text-gold")}
      </div>
    </div>
  );
}

/* ---------------- Scroll reveal ---------------- */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={cx("reveal", inView && "reveal-in", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/* ---------------- Small bits ---------------- */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("animate-spin-slow h-4 w-4", className)} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status] ?? STATUS_META.processing;
  return (
    <span className={cx("chip border", m.cls)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {m.label}
    </span>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1.5 flex items-center gap-1 text-xs text-flare">{msg}</p>;
}
