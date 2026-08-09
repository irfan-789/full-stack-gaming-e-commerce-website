"use client";
// ============================================================
// Game details — quantity stepper, add to cart, wishlist toggle
// ============================================================
import { useState } from "react";
import type { GameT } from "@/lib/types";
import { money, discountUnit, clamp, cx, emit, EVT_CART } from "@/lib/utils";
import { Icon, Spinner } from "@/components/ui";
import { useToast } from "@/components/ToastContext";

export default function DetailActions({ game, wishlisted }: { game: GameT; wishlisted: boolean }) {
  const { push } = useToast();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [wished, setWished] = useState(wishlisted);
  const unit = discountUnit(game.priceCents, game.discountPct);

  async function add() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: game.id, quantity: qty }),
      });
      if (!res.ok) throw new Error();
      push("success", `${qty}× ${game.title} added to your cart`);
      emit(EVT_CART);
    } catch {
      push("error", "Could not add to cart");
    } finally {
      setBusy(false);
    }
  }

  async function toggleWish() {
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: game.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setWished(data.active);
      push(data.active ? "success" : "info", data.active ? "Saved to your wishlist" : "Removed from wishlist");
    } catch {
      push("error", "Wishlist update failed");
    }
  }

  return (
    <div className="card-glass p-5 chamfer">
      <div className="flex items-end justify-between gap-4">
        <div>
          {game.discountPct > 0 && (
            <div className="flex items-center gap-2">
              <span className="chip bg-flare text-white">-{game.discountPct}%</span>
              <span className="text-sm text-dim line-through">{money(game.priceCents)}</span>
            </div>
          )}
          <div className={cx("mt-1 font-display text-4xl font-bold", game.discountPct > 0 ? "text-mint" : "text-neon")}>
            {money(unit)}
          </div>
        </div>
        {game.discountPct > 0 && (
          <div className="text-right text-xs text-dim">
            You save <span className="font-semibold text-mint">{money(game.priceCents - unit)}</span>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {/* Quantity stepper */}
        <div className="flex items-center border border-edge bg-abyss/70">
          <button
            onClick={() => setQty((v) => clamp(v - 1, 1, 10))}
            aria-label="Decrease quantity"
            className="grid h-11 w-11 cursor-pointer place-items-center text-dim transition-colors hover:text-neon"
          >
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <span className="w-8 text-center font-display text-base font-bold tabular-nums">{qty}</span>
          <button
            onClick={() => setQty((v) => clamp(v + 1, 1, 10))}
            aria-label="Increase quantity"
            className="grid h-11 w-11 cursor-pointer place-items-center text-dim transition-colors hover:text-neon"
          >
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </div>

        <button onClick={add} disabled={busy} className="btn-neon flex-1 basis-40 py-3.5!">
          {busy ? <Spinner /> : <Icon name="cart" className="h-4.5 w-4.5" />}
          Add to cart
        </button>

        <button
          onClick={toggleWish}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={cx(
            "grid h-12 w-12 cursor-pointer place-items-center border transition-all",
            wished
              ? "border-flare/60 bg-flare/15 text-flare shadow-[0_0_18px_rgba(255,61,129,0.3)]"
              : "border-edge bg-abyss/70 text-dim hover:border-flare/50 hover:text-flare"
          )}
        >
          <Icon name="heart" className="h-5 w-5" filled={wished} />
        </button>
      </div>

      <ul className="mt-5 space-y-2 border-t border-edge/60 pt-4 text-xs text-dim">
        {[
          ["download", "Instant digital key — delivered to your inbox"],
          ["shield", "Buyer protection & 14-day refund window"],
          ["bolt", "Region-free activation, worldwide"],
        ].map(([icon, text]) => (
          <li key={text} className="flex items-center gap-2.5">
            <Icon name={icon} className="h-3.5 w-3.5 shrink-0 text-neon" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
