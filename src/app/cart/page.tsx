"use client";
// ============================================================
// GameVerse Store — Shopping cart
// ============================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CartItemT } from "@/lib/types";
import { money, discountUnit, clamp, emit, EVT_CART } from "@/lib/utils";
import { Icon, Reveal, Spinner } from "@/components/ui";
import { useToast } from "@/components/ToastContext";

export default function CartPage() {
  const router = useRouter();
  const { push } = useToast();
  const [items, setItems] = useState<CartItemT[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/cart");
      const data = await res.json();
      setItems(data.items);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setQty(item: CartItemT, qty: number) {
    const q = clamp(qty, 1, 99);
    setItems((prev) => prev?.map((i) => (i.id === item.id ? { ...i, quantity: q } : i)) ?? null);
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, quantity: q }),
    });
    emit(EVT_CART);
  }

  async function remove(item: CartItemT) {
    setBusyId(item.id);
    await fetch("/api/cart", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    });
    setItems((prev) => prev?.filter((i) => i.id !== item.id) ?? null);
    setBusyId(null);
    push("info", `${item.game.title} removed from cart`);
    emit(EVT_CART);
  }

  async function moveToWishlist(item: CartItemT) {
    setBusyId(item.id);
    try {
      await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId: item.game.id }),
      });
      await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      setItems((prev) => prev?.filter((i) => i.id !== item.id) ?? null);
      push("success", `${item.game.title} moved to wishlist`);
      emit(EVT_CART);
    } catch {
      push("error", "Could not move to wishlist");
    } finally {
      setBusyId(null);
    }
  }

  async function checkout() {
    setCheckingOut(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      router.push(data.user ? "/checkout" : "/login?next=/checkout");
    } finally {
      setCheckingOut(false);
    }
  }

  const subtotal = items?.reduce((s, i) => s + discountUnit(i.game.priceCents, i.game.discountPct) * i.quantity, 0) ?? 0;
  const savings = items?.reduce((s, i) => s + (i.game.priceCents - discountUnit(i.game.priceCents, i.game.discountPct)) * i.quantity, 0) ?? 0;
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + tax;
  const count = items?.reduce((s, i) => s + i.quantity, 0) ?? 0;

  return (
    <div className="wrap py-12">
      <Reveal>
        <p className="section-eyebrow mb-2">// Inventory check</p>
        <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
          Your <span className="text-neon text-glow">cart</span>
        </h1>
      </Reveal>

      {items === null ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-32" />
            ))}
          </div>
          <div className="skeleton h-64" />
        </div>
      ) : items.length === 0 ? (
        <div className="card-glass mt-10 flex flex-col items-center px-6 py-20 text-center chamfer">
          <div className="grid h-20 w-20 place-items-center border border-edge bg-panel/60 chamfer-sm">
            <Icon name="cart" className="h-9 w-9 text-edge" />
          </div>
          <h2 className="mt-6 font-display text-2xl font-bold uppercase">Cart is empty</h2>
          <p className="mt-2 max-w-sm text-sm text-dim">
            Your loadout is light, player. Grab a title from the catalog and come back armed.
          </p>
          <Link href="/games" className="btn-neon mt-7">
            <Icon name="gamepad" className="h-4 w-4" />
            Browse games
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          {/* Items */}
          <div className="space-y-4">
            {items.map((item) => {
              const unit = discountUnit(item.game.priceCents, item.game.discountPct);
              return (
                <div key={item.id} className="card-glass animate-pop-in flex gap-4 p-4 chamfer-sm">
                  <Link href={`/games/${item.game.slug}`} className="block w-20 shrink-0 overflow-hidden chamfer-sm sm:w-24">
                    <img
                      src={item.game.coverUrl}
                      alt={item.game.title}
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/covers/game-cover.svg";
                      }}
                      className="aspect-[3/4] w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/games/${item.game.slug}`} className="block truncate font-display text-base font-semibold transition-colors hover:text-neon sm:text-lg">
                          {item.game.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-dim">
                          {item.game.categoryName} · {item.game.developer}
                        </p>
                        {item.game.discountPct > 0 && (
                          <span className="chip mt-1.5 bg-flare/15 text-flare">-{item.game.discountPct}% applied</span>
                        )}
                      </div>
                      <div className="text-right">
                        {item.game.discountPct > 0 && (
                          <div className="text-xs text-dim line-through">{money(item.game.priceCents * item.quantity)}</div>
                        )}
                        <div className="font-display text-lg font-bold text-neon">{money(unit * item.quantity)}</div>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <div className="flex items-center border border-edge bg-abyss/70">
                        <button onClick={() => setQty(item, item.quantity - 1)} aria-label="Decrease quantity" className="grid h-9 w-9 cursor-pointer place-items-center text-dim transition-colors hover:text-neon">
                          <Icon name="minus" className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center font-display text-sm font-bold tabular-nums">{item.quantity}</span>
                        <button onClick={() => setQty(item, item.quantity + 1)} aria-label="Increase quantity" className="grid h-9 w-9 cursor-pointer place-items-center text-dim transition-colors hover:text-neon">
                          <Icon name="plus" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => moveToWishlist(item)} disabled={busyId === item.id} className="btn-ghost px-3! py-2! text-[11px]!">
                          <Icon name="heart" className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Save for later</span>
                        </button>
                        <button onClick={() => remove(item)} disabled={busyId === item.id} aria-label={`Remove ${item.game.title}`} className="grid h-9 w-9 cursor-pointer place-items-center border border-edge text-dim transition-all hover:border-flare/50 hover:text-flare">
                          {busyId === item.id ? <Spinner /> : <Icon name="trash" className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="card-glass sticky top-28 p-6 chamfer">
            <h2 className="font-display text-lg font-bold tracking-wide uppercase">Order summary</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-dim">Subtotal ({count} items)</dt>
                <dd className="font-display font-semibold">{money(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-dim">Neon Week savings</dt>
                <dd className="font-display font-semibold text-mint">−{money(savings)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-dim">Tax (8%)</dt>
                <dd className="font-display font-semibold">{money(tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-edge/70 pt-3 text-base">
                <dt className="font-display font-bold uppercase">Total</dt>
                <dd className="font-display text-2xl font-bold text-neon">{money(total)}</dd>
              </div>
            </dl>
            <button onClick={checkout} disabled={checkingOut} className="btn-neon mt-6 w-full py-3.5!">
              {checkingOut ? <Spinner /> : <Icon name="shield" className="h-4 w-4" />}
              Secure checkout
            </button>
            <Link href="/games" className="mt-3 block text-center font-display text-xs tracking-widest text-dim uppercase transition-colors hover:text-neon">
              ← Continue shopping
            </Link>
            <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-dim">
              <Icon name="shield" className="h-3.5 w-3.5 text-mint" />
              256-bit encrypted demo checkout
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
