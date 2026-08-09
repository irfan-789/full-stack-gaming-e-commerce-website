"use client";
// ============================================================
// GameVerse Store — home page client widgets
// Hero actions · deal countdown · promo ticker
// ============================================================
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { GameT } from "@/lib/types";
import { money, discountUnit, cx, emit, EVT_CART } from "@/lib/utils";
import { Icon, Spinner } from "./ui";
import { useToast } from "./ToastContext";

/* ---------------- Hero actions ---------------- */
export function HeroActions({ game }: { game: GameT }) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const unit = discountUnit(game.priceCents, game.discountPct);

  async function add() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: game.id }),
      });
      if (!res.ok) throw new Error();
      push("success", `${game.title} added to your cart`);
      emit(EVT_CART);
    } catch {
      push("error", "Could not add to cart");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={add} disabled={busy} className="btn-neon px-7! py-3.5!">
        {busy ? <Spinner /> : <Icon name="cart" className="h-4.5 w-4.5" />}
        Add to cart · {money(unit)}
      </button>
      <Link href={`/games/${game.slug}`} className="btn-ghost">
        Full intel
        <Icon name="arrow" className="h-4 w-4" />
      </Link>
    </div>
  );
}

/* ---------------- Neon Week countdown ---------------- */
export function DealsCountdown() {
  const target = useMemo(() => Date.now() + (2 * 24 + 14) * 3_600_000 + 22 * 60_000, []);
  const [left, setLeft] = useState(target - Date.now());

  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => clearInterval(t);
  }, [target]);

  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  const cells = [
    [d, "days"],
    [h, "hrs"],
    [m, "min"],
    [s, "sec"],
  ] as const;

  return (
    <div className="flex items-center gap-2" role="timer" aria-label="Sale countdown">
      {cells.map(([v, label], i) => (
        <div key={label} className="flex items-center gap-2">
          <div className="card-glass flex w-14 flex-col items-center py-1.5 chamfer-sm">
            <span className="font-display text-xl leading-none font-bold text-flare tabular-nums">
              {String(v).padStart(2, "0")}
            </span>
            <span className="mt-1 font-display text-[9px] tracking-[0.2em] text-dim uppercase">{label}</span>
          </div>
          {i < 3 && <span className="animate-blink font-display text-lg text-flare/60">:</span>}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Promo ticker ---------------- */
const TICKER = [
  ["Instant key delivery", "text-neon"],
  ["Neon Week: up to 50% off", "text-flare"],
  ["24/7 support crew", "text-dim"],
  ["Secure checkout", "text-mint"],
  ["New drops every Friday", "text-volt"],
  ["Free DLC weekends", "text-gold"],
] as const;

export function Ticker() {
  const items = [...TICKER, ...TICKER];
  return (
    <div className="relative overflow-hidden border-y border-edge/70 bg-abyss/70 py-3">
      <div className="ticker-track gap-10">
        {items.map(([text, color], i) => (
          <span key={i} className="flex shrink-0 items-center gap-10">
            <span className={cx("font-display text-xs font-semibold tracking-[0.28em] uppercase", color)}>
              {text}
            </span>
            <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 text-edge" fill="currentColor" aria-hidden>
              <path d="M12 2l10 10-10 10L2 12 12 2Z" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}
