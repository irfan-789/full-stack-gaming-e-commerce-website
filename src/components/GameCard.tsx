"use client";
// ============================================================
// GameVerse Store — game card (add to cart + wishlist toggle)
// ============================================================
import { useState } from "react";
import Link from "next/link";
import type { GameT } from "@/lib/types";
import { money, discountUnit, cx, emit, EVT_CART, EVT_WISH } from "@/lib/utils";
import { Icon, Stars, Spinner } from "./ui";
import { useToast } from "./ToastContext";

export default function GameCard({
  game,
  rank,
  wishlisted = false,
}: {
  game: GameT;
  rank?: number;
  wishlisted?: boolean;
}) {
  const { push } = useToast();
  const [adding, setAdding] = useState(false);
  const [wished, setWished] = useState(wishlisted);
  const unit = discountUnit(game.priceCents, game.discountPct);

  async function addToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (adding) return;
    setAdding(true);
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
      push("error", "Could not add to cart — try again");
    } finally {
      setAdding(false);
    }
  }

  async function toggleWish(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: game.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setWished(data.active);
      emit(EVT_WISH);
      push(data.active ? "success" : "info", data.active ? `${game.title} saved to wishlist` : `${game.title} removed from wishlist`);
    } catch {
      push("error", "Wishlist update failed");
    }
  }

  return (
    <Link href={`/games/${game.slug}`} className="game-card group flex h-full w-full min-w-0 flex-col">
      {/* Cover */}
      <div className="relative aspect-[3/4] overflow-hidden bg-abyss">
        <img
          src={game.coverUrl}
          alt={`${game.title} cover art`}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/covers/game-cover.svg";
          }}
          className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060a14] via-transparent to-transparent opacity-80" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {game.discountPct > 0 && (
            <span className="chip bg-flare text-white shadow-[0_0_16px_rgba(255,61,129,0.5)]">
              <Icon name="bolt" className="h-3 w-3" />-{game.discountPct}%
            </span>
          )}
          {game.isNew && <span className="chip bg-mint text-[#03210f]">New</span>}
          {game.bestSeller && !game.isNew && <span className="chip bg-gold text-[#241500]">Best seller</span>}
        </div>

        {/* Wishlist */}
        <button
          onClick={toggleWish}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className={cx(
            "absolute top-2.5 right-2.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full border backdrop-blur-md transition-all duration-200",
            wished
              ? "border-flare/60 bg-flare/20 text-flare"
              : "border-white/10 bg-black/40 text-white/70 hover:border-flare/50 hover:text-flare"
          )}
        >
          <Icon name="heart" className="h-4.5 w-4.5" filled={wished} />
        </button>

        {/* Rank numeral for rails */}
        {rank !== undefined && (
          <span
            className="absolute bottom-1 left-3 font-display text-6xl leading-none font-bold text-transparent select-none"
            style={{ WebkitTextStroke: "1.5px rgba(0,224,255,0.55)" }}
            aria-hidden
          >
            {String(rank).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-display text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: game.accent }}
          >
            {game.categoryName ?? "—"}
          </span>
          <span className="font-display text-[10px] text-dim">{game.releaseYear}</span>
        </div>

        <h3 className="font-display text-lg leading-tight font-semibold text-ink transition-colors group-hover:text-neon">
          {game.title}
        </h3>

        <div className="flex items-center gap-2">
          <Stars rating={game.rating} size="h-3.5 w-3.5" />
          <span className="text-xs text-dim">
            {game.rating.toFixed(1)} ({game.ratingCount.toLocaleString()})
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="leading-tight">
            {game.discountPct > 0 && (
              <div className="text-xs text-dim line-through">{money(game.priceCents)}</div>
            )}
            <div className={cx("font-display text-lg font-bold", game.discountPct > 0 ? "text-mint" : "text-neon")}>
              {money(unit)}
            </div>
          </div>
          <button
            onClick={addToCart}
            disabled={adding}
            className="btn-neon cursor-pointer px-3.5! py-2.5! text-xs!"
            aria-label={`Add ${game.title} to cart`}
          >
            {adding ? <Spinner className="h-4 w-4" /> : <Icon name="cart" className="h-4 w-4" />}
            Add
          </button>
        </div>
      </div>
    </Link>
  );
}
