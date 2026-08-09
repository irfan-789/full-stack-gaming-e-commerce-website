"use client";
// ============================================================
// GameVerse Store — User dashboard (overview / wishlist / account)
// ============================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { GameT, MeT, OrderT } from "@/lib/types";
import { money, fmtDate, cx, emit, EVT_AUTH, EVT_CART, EVT_WISH } from "@/lib/utils";
import GameCard from "@/components/GameCard";
import { Icon, Reveal, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/ToastContext";

const TABS = [
  { id: "overview", label: "Overview", icon: "dash" },
  { id: "wishlist", label: "Wishlist", icon: "heart" },
  { id: "account", label: "Account", icon: "user" },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const { push } = useToast();
  const tabParam = useSearchParams().get("tab");
  const tab = tabParam === "wishlist" || tabParam === "account" ? tabParam : "overview";

  const [me, setMe] = useState<MeT | null | undefined>(undefined);
  const [orders, setOrders] = useState<OrderT[]>([]);
  const [wish, setWish] = useState<GameT[] | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    const [meRes, ordRes, wishRes] = await Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/orders").then((r) => r.json()).catch(() => ({ orders: [] })),
      fetch("/api/wishlist").then((r) => r.json()).catch(() => ({ items: [] })),
    ]);
    if (!meRes.user) {
      router.replace("/login?next=/dashboard");
      return;
    }
    setMe(meRes.user);
    setName(meRes.user.name);
    setOrders(ordRes.orders ?? []);
    setWish(wishRes.items ?? []);
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const onWish = () =>
      fetch("/api/wishlist")
        .then((r) => r.json())
        .then((d) => setWish(d.items ?? []))
        .catch(() => {});
    window.addEventListener(EVT_WISH, onWish);
    return () => window.removeEventListener(EVT_WISH, onWish);
  }, []);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      push("error", "Name must be at least 2 characters");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setMe(data.user);
      push("success", "Profile updated");
      emit(EVT_AUTH);
    } else {
      push("error", data.error ?? "Update failed");
    }
  }

  async function addWishToCart(g: GameT) {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId: g.id }),
    });
    if (res.ok) {
      push("success", `${g.title} added to cart`);
      emit(EVT_CART);
    } else {
      push("error", "Could not add to cart");
    }
  }

  if (!me) {
    return (
      <div className="wrap space-y-6 py-12">
        <div className="skeleton h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
        <div className="skeleton h-64" />
      </div>
    );
  }

  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.totalCents, 0);
  const stats = [
    { label: "Orders placed", value: String(orders.length), icon: "box", color: "var(--color-neon)" },
    { label: "Total invested", value: money(spent), icon: "bolt", color: "var(--color-mint)" },
    { label: "Wishlist", value: String(wish?.length ?? 0), icon: "heart", color: "var(--color-flare)" },
    { label: "Player since", value: me ? fmtDate(me.createdAt) : "—", icon: "shield", color: "var(--color-volt)" },
  ];

  return (
    <div className="wrap py-12">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow mb-2">// Player HQ</p>
          <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
            Hey, <span className="text-neon text-glow">{me.name.split(" ")[0]}</span>
          </h1>
          <p className="mt-2 text-sm text-dim">Your grid status, wishlist and account controls.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full font-display text-lg font-bold text-void" style={{ background: `hsl(${me.hue} 90% 65%)` }}>
            {me.name.slice(0, 1).toUpperCase()}
          </span>
          {me.isAdmin && (
            <Link href="/admin" className="btn-volt px-4! py-2.5! text-xs!">
              <Icon name="shield" className="h-4 w-4" />
              Admin panel
            </Link>
          )}
        </div>
      </Reveal>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => router.replace(`/dashboard${t.id === "overview" ? "" : `?tab=${t.id}`}`)}
            className={cx(
              "btn px-5! py-2.5! text-xs! chamfer-sm border",
              tab === t.id
                ? "border-neon/50 bg-neon/10 text-neon"
                : "border-edge bg-panel/50 text-dim hover:text-ink"
            )}
          >
            <Icon name={t.icon} className="h-4 w-4" />
            {t.label}
            {t.id === "wishlist" && wish && <span className="ml-1 text-flare">{wish.length}</span>}
          </button>
        ))}
      </div>

      {/* ---------- Overview ---------- */}
      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 70}>
                <div className="card-glass p-5 chamfer-sm" style={{ borderTop: `2px solid ${s.color}66` }}>
                  <Icon name={s.icon} className="h-5 w-5" filled={false} />
                  <p className="mt-3 truncate font-display text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                  <p className="mt-1 font-display text-[10px] tracking-[0.2em] text-dim uppercase">{s.label}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold tracking-wide uppercase">Recent orders</h2>
              <Link href="/orders" className="nav-link">Full history →</Link>
            </div>
            {orders.length === 0 ? (
              <div className="card-glass px-6 py-12 text-center chamfer">
                <p className="text-dim">No orders yet — your first drop awaits.</p>
                <Link href="/games" className="btn-neon mt-5">Browse the catalog</Link>
              </div>
            ) : (
              <div className="card-glass divide-y divide-edge/50 overflow-hidden chamfer-sm">
                {orders.slice(0, 4).map((o) => (
                  <Link key={o.id} href="/orders" className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-neon/5">
                    <span className="font-display text-sm font-bold text-neon">{o.orderNumber}</span>
                    <span className="text-xs text-dim">{fmtDate(o.createdAt)}</span>
                    <span className="text-xs text-dim">· {o.items.reduce((s, i) => s + i.quantity, 0)} items</span>
                    <span className="ml-auto font-display font-bold">{money(o.totalCents)}</span>
                    <StatusBadge status={o.status} />
                  </Link>
                ))}
              </div>
            )}
          </Reveal>
        </div>
      )}

      {/* ---------- Wishlist ---------- */}
      {tab === "wishlist" && (
        <div className="mt-8">
          {wish === null ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[3/5.2]" />
              ))}
            </div>
          ) : wish.length === 0 ? (
            <div className="card-glass flex flex-col items-center px-6 py-16 text-center chamfer">
              <Icon name="heart" className="h-10 w-10 text-edge" />
              <h2 className="mt-4 font-display text-xl font-bold uppercase">Wishlist is empty</h2>
              <p className="mt-2 max-w-sm text-sm text-dim">Tap the heart on any game to stash it here for later.</p>
              <Link href="/games" className="btn-ghost mt-6">Find something to love</Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wish.map((g) => (
                <div key={g.id} className="relative">
                  <GameCard game={g} wishlisted />
                  <button onClick={() => addWishToCart(g)} className="btn-volt absolute right-3 bottom-3 z-10 px-3! py-2! text-[10px]! shadow-lg">
                    <Icon name="cart" className="h-3.5 w-3.5" />
                    Add to cart
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------- Account ---------- */}
      {tab === "account" && me && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Reveal className="card-glass p-6 chamfer">
            <h2 className="font-display text-lg font-bold tracking-wide uppercase">Profile</h2>
            <form onSubmit={saveName} className="mt-5 space-y-4">
              <div>
                <label htmlFor="acc-name" className="label">Gamer name</label>
                <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor="acc-email" className="label">Email (locked)</label>
                <input id="acc-email" value={me.email} disabled className="input opacity-60" />
              </div>
              <button type="submit" disabled={saving || name.trim() === me.name} className="btn-neon">
                {saving ? "Saving…" : "Save changes"}
              </button>
            </form>
          </Reveal>
          <Reveal delay={80} className="card-glass p-6 chamfer">
            <h2 className="font-display text-lg font-bold tracking-wide uppercase">Status</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between border-b border-edge/50 pb-3">
                <dt className="text-dim">Player ID</dt>
                <dd className="font-display font-semibold text-neon">#{String(me.id).padStart(5, "0")}</dd>
              </div>
              <div className="flex justify-between border-b border-edge/50 pb-3">
                <dt className="text-dim">Role</dt>
                <dd>
                  <span className={cx("chip border", me.isAdmin ? "border-volt/50 bg-volt/10 text-volt" : "border-neon/40 bg-neon/5 text-neon")}>
                    {me.isAdmin ? "Admin" : "Player"}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between border-b border-edge/50 pb-3">
                <dt className="text-dim">Avatar hue</dt>
                <dd className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full" style={{ background: `hsl(${me.hue} 90% 65%)` }} />
                  <span className="font-display">{me.hue}°</span>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-dim">Member since</dt>
                <dd className="font-display font-semibold">{fmtDate(me.createdAt)}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      )}
    </div>
  );
}
