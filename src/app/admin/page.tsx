"use client";
// ============================================================
// GameVerse Store — Admin dashboard
// Stats · Games CRUD · Orders · Users · Inbox
// ============================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MeT } from "@/lib/types";
import { money, fmtDate, fmtDateTime, cx } from "@/lib/utils";
import { Icon, Reveal, Spinner, StatusBadge, FieldError } from "@/components/ui";
import { useToast } from "@/components/ToastContext";

type AGame = {
  id: number; slug: string; title: string; tagline: string; description: string;
  categoryId: number | null; categoryName: string | null;
  priceCents: number; discountPct: number; rating: number; ratingCount: number;
  coverUrl: string; accent: string; featured: boolean; bestSeller: boolean; isNew: boolean;
  releaseYear: number; developer: string; publisher: string;
  platforms: string[]; features: string[]; minSpecs: string[]; createdAt: string;
};
type AOrder = {
  id: number; orderNumber: string; totalCents: number; discountCents: number; status: string;
  createdAt: string; email: string; customerName: string; items: { id: number; title: string; quantity: number }[];
};
type AUser = {
  id: number; name: string; email: string; isAdmin: boolean; hue: number; createdAt: string;
  orderCount: number; spentCents: number;
};
type Msg = { id: number; name: string; email: string; subject: string; body: string; createdAt: string };
type Stats = {
  revenue: number; discountsGiven: number; orders: number; users: number; games: number; messageCount: number;
  chart: { label: string; revenue: number; orders: number }[];
  recentOrders: { id: number; orderNumber: string; totalCents: number; status: string; createdAt: string; email: string }[];
  messages: Msg[];
};
type Cat = { id: number; slug: string; name: string; accent: string; count: number };

const COVERS = ["/covers/game-cover.svg"];

const EMPTY_FORM = {
  title: "", categoryId: "", price: "49.99", discountPct: "0", rating: "4.5", ratingCount: "100",
  releaseYear: "2026", developer: "", publisher: "", coverUrl: COVERS[0], accent: "#00E0FF",
  tagline: "", description: "", platforms: "PC", features: "", minSpecs: "",
  featured: false, bestSeller: false, isNew: false,
};

const TABS = [
  { id: "overview", label: "Overview", icon: "dash" },
  { id: "games", label: "Games", icon: "gamepad" },
  { id: "orders", label: "Orders", icon: "box" },
  { id: "users", label: "Users", icon: "user" },
  { id: "inbox", label: "Inbox", icon: "mail" },
] as const;

export default function AdminPage() {
  const router = useRouter();
  const { push } = useToast();
  const [me, setMe] = useState<MeT | null | undefined>(undefined);
  const [tab, setTab] = useState<string>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [games, setGames] = useState<AGame[] | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [orders, setOrders] = useState<AOrder[] | null>(null);
  const [userList, setUserList] = useState<AUser[] | null>(null);
  const [editing, setEditing] = useState<AGame | "new" | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErr, setFormErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: "game" | "user"; id: number } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  /* ---------- data loading ---------- */
  const loadStats = useCallback(async () => {
    const d = await fetch("/api/admin/stats").then((r) => r.json()).catch(() => null);
    if (d) setStats(d);
  }, []);
  const loadGames = useCallback(async () => {
    const d = await fetch("/api/admin/games").then((r) => r.json()).catch(() => ({ games: [] }));
    setGames(d.games ?? []);
  }, []);
  const loadOrders = useCallback(async () => {
    const d = await fetch("/api/admin/orders").then((r) => r.json()).catch(() => ({ orders: [] }));
    setOrders(d.orders ?? []);
  }, []);
  const loadUsers = useCallback(async () => {
    const d = await fetch("/api/admin/users").then((r) => r.json()).catch(() => ({ users: [] }));
    setUserList(d.users ?? []);
  }, []);
  const loadCats = useCallback(async () => {
    const d = await fetch("/api/games").then((r) => r.json()).catch(() => ({ categories: [] }));
    setCats(d.categories ?? []);
  }, []);

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me").then((r) => r.json());
      if (!meRes.user) return router.replace("/login?next=/admin");
      if (!meRes.user.isAdmin) { setMe(meRes.user); return; }
      setMe(meRes.user);
      loadStats(); loadGames(); loadCats();
    })();
  }, [router, loadStats, loadGames, loadCats]);

  useEffect(() => { if (tab === "orders" && !orders) loadOrders(); }, [tab, orders, loadOrders]);
  useEffect(() => { if (tab === "users" && !userList) loadUsers(); }, [tab, userList, loadUsers]);

  /* ---------- game form ---------- */
  function openEditor(g: AGame | "new") {
    setEditing(g);
    setFormErr("");
    if (g === "new") { setForm(EMPTY_FORM); return; }
    setForm({
      title: g.title, categoryId: g.categoryId ? String(g.categoryId) : "",
      price: (g.priceCents / 100).toFixed(2), discountPct: String(g.discountPct),
      rating: String(g.rating), ratingCount: String(g.ratingCount),
      releaseYear: String(g.releaseYear), developer: g.developer, publisher: g.publisher,
      coverUrl: g.coverUrl, accent: g.accent, tagline: g.tagline, description: g.description,
      platforms: g.platforms.join(", "), features: g.features.join("\n"), minSpecs: g.minSpecs.join("\n"),
      featured: g.featured, bestSeller: g.bestSeller, isNew: g.isNew,
    });
  }

  async function saveGame() {
    if (form.title.trim().length < 2) { setFormErr("Title is required"); return; }
    const price = parseFloat(form.price);
    if (Number.isNaN(price) || price <= 0) { setFormErr("Enter a valid price"); return; }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      categoryId: form.categoryId || null,
      priceCents: Math.round(price * 100),
      discountPct: Number(form.discountPct) || 0,
      rating: Number(form.rating) || 4,
      ratingCount: Number(form.ratingCount) || 0,
      releaseYear: Number(form.releaseYear) || 2026,
      developer: form.developer.trim(), publisher: form.publisher.trim(),
      coverUrl: form.coverUrl, accent: form.accent,
      tagline: form.tagline.trim(), description: form.description.trim(),
      platforms: form.platforms.split(",").map((s) => s.trim()).filter(Boolean),
      features: form.features.split("\n").map((s) => s.trim()).filter(Boolean),
      minSpecs: form.minSpecs.split("\n").map((s) => s.trim()).filter(Boolean),
      featured: form.featured, bestSeller: form.bestSeller, isNew: form.isNew,
    };
    const isEdit = editing !== "new";
    const res = await fetch("/api/admin/games", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { id: (editing as AGame).id, ...payload } : payload),
    }).finally(() => setSaving(false));
    const data = await res.json();
    if (!res.ok) { setFormErr(data.error ?? "Save failed"); return; }
    push("success", isEdit ? "Game updated" : "Game published to the store");
    setEditing(null);
    loadGames(); loadStats();
  }

  async function deleteGame(id: number) {
    setBusyId(id);
    const res = await fetch("/api/admin/games", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).finally(() => setBusyId(null));
    if (res.ok) {
      push("info", "Game removed from catalog");
      setConfirmDelete(null);
      loadGames(); loadStats();
    }
  }

  async function setOrderStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      push("success", `Order marked as ${status}`);
      setOrders((prev) => prev?.map((o) => (o.id === id ? { ...o, status } : o)) ?? null);
      loadStats();
    }
  }

  async function toggleAdmin(u: AUser) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isAdmin: !u.isAdmin }),
    });
    if (res.ok) {
      push("success", `${u.name} is now ${u.isAdmin ? "a player" : "an admin"}`);
      setUserList((prev) => prev?.map((x) => (x.id === u.id ? { ...x, isAdmin: !u.isAdmin } : x)) ?? null);
    }
  }

  async function deleteUser(id: number) {
    setBusyId(id);
    const res = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).finally(() => setBusyId(null));
    if (res.ok) {
      push("info", "User account deleted");
      setConfirmDelete(null);
      loadUsers(); loadStats();
    }
  }

  /* ---------- render guards ---------- */
  if (me === undefined) {
    return (
      <div className="wrap space-y-6 py-12">
        <div className="skeleton h-10 w-80" />
        <div className="grid gap-4 sm:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28" />)}</div>
        <div className="skeleton h-72" />
      </div>
    );
  }
  if (!me?.isAdmin) {
    return (
      <div className="wrap flex justify-center py-24">
        <div className="card-glass max-w-md p-10 text-center chamfer">
          <Icon name="shield" className="mx-auto h-12 w-12 text-flare" />
          <h1 className="mt-5 font-display text-2xl font-bold uppercase">Access denied</h1>
          <p className="mt-2 text-sm text-dim">
            This sector requires admin clearance. Sign in with an admin account to manage the store.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="btn-neon">Sign in</Link>
            <Link href="/" className="btn-ghost">Back home</Link>
          </div>
        </div>
      </div>
    );
  }

  const maxRev = Math.max(...(stats?.chart.map((c) => c.revenue) ?? [1]), 1);
  const kpis = stats
    ? [
        { label: "Total revenue", value: money(stats.revenue), icon: "bolt", color: "var(--color-mint)" },
        { label: "Orders", value: String(stats.orders), icon: "box", color: "var(--color-neon)" },
        { label: "Players", value: String(stats.users), icon: "user", color: "var(--color-volt)" },
        { label: "Live games", value: String(stats.games), icon: "gamepad", color: "var(--color-flare)" },
      ]
    : [];

  const f = (key: keyof typeof EMPTY_FORM) =>
    typeof EMPTY_FORM[key] === "boolean"
      ? undefined
      : (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
          setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="wrap py-12">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-eyebrow mb-2! text-volt!">// Command deck</p>
          <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
            Admin <span className="text-volt text-glow-volt">panel</span>
          </h1>
        </div>
        <span className="chip border border-volt/40 bg-volt/10 text-volt">
          <Icon name="shield" className="h-3.5 w-3.5" /> {me.name}
        </span>
      </Reveal>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cx(
              "btn px-5! py-2.5! text-xs! chamfer-sm border whitespace-nowrap",
              tab === t.id ? "border-volt/60 bg-volt/15 text-volt" : "border-edge bg-panel/50 text-dim hover:text-ink"
            )}
          >
            <Icon name={t.icon} className="h-4 w-4" />
            {t.label}
            {t.id === "inbox" && stats && stats.messageCount > 0 && <span className="ml-1 text-flare">{stats.messageCount}</span>}
          </button>
        ))}
      </div>

      {/* ================= Overview ================= */}
      {tab === "overview" && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpis.map((k, i) => (
              <Reveal key={k.label} delay={i * 70}>
                <div className="card-glass p-5 chamfer-sm" style={{ borderTop: `2px solid ${k.color}66` }}>
                  <div className="flex items-center justify-between">
                    <Icon name={k.icon} className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-display text-2xl font-bold" style={{ color: k.color }}>{k.value}</p>
                  <p className="mt-1 font-display text-[10px] tracking-[0.2em] text-dim uppercase">{k.label}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            {/* Revenue chart */}
            <Reveal className="card-glass p-6 chamfer">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold tracking-wide uppercase">Revenue · last 7 days</h2>
                {stats && (
                  <span className="font-display text-xs text-dim">
                    discounts given <b className="text-mint">{money(stats.discountsGiven)}</b>
                  </span>
                )}
              </div>
              <div className="mt-6 flex h-44 items-end gap-3">
                {(stats?.chart ?? []).map((c, i) => (
                  <div key={i} className="group flex flex-1 flex-col items-center gap-2" title={`${c.label}: ${money(c.revenue)} · ${c.orders} orders`}>
                    <span className="font-display text-[10px] font-semibold text-neon opacity-0 transition-opacity group-hover:opacity-100">
                      {money(c.revenue)}
                    </span>
                    <div
                      className="w-full max-w-12 border border-neon/40 bg-neon/20 transition-all duration-300 group-hover:bg-neon/45 group-hover:shadow-[0_0_18px_rgba(0,224,255,0.4)]"
                      style={{ height: `${Math.max(4, (c.revenue / maxRev) * 100)}%` }}
                    />
                    <span className="font-display text-[10px] tracking-widest text-dim uppercase">{c.label}</span>
                  </div>
                ))}
              </div>
            </Reveal>

            {/* Recent orders */}
            <Reveal delay={100} className="card-glass p-6 chamfer">
              <h2 className="font-display text-lg font-bold tracking-wide uppercase">Recent orders</h2>
              <div className="mt-4 divide-y divide-edge/50">
                {(stats?.recentOrders ?? []).map((o) => (
                  <div key={o.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="font-display font-semibold text-neon">{o.orderNumber}</span>
                    <span className="hidden truncate text-xs text-dim sm:block">{o.email}</span>
                    <span className="ml-auto font-display font-semibold">{money(o.totalCents)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                ))}
              </div>
              <button onClick={() => { setTab("orders"); if (!orders) loadOrders(); }} className="btn-ghost mt-4 w-full py-2.5! text-xs!">
                Manage all orders
              </button>
            </Reveal>
          </div>
        </div>
      )}

      {/* ================= Games ================= */}
      {tab === "games" && (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold tracking-wide uppercase">Catalog ({games?.length ?? "…"})</h2>
            <button onClick={() => openEditor("new")} className="btn-neon px-4! py-2.5! text-xs!">
              <Icon name="plus" className="h-4 w-4" /> Add game
            </button>
          </div>
          <div className="card-glass overflow-x-auto chamfer">
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-edge/70 bg-panel/60">
                <tr>
                  <th className="table-th">Game</th>
                  <th className="table-th">Category</th>
                  <th className="table-th">Price</th>
                  <th className="table-th">Disc.</th>
                  <th className="table-th">Rating</th>
                  <th className="table-th">Flags</th>
                  <th className="table-th text-right!">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge/40">
                {(games ?? []).map((g) => (
                  <tr key={g.id} className="transition-colors hover:bg-neon/5">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <img src={g.coverUrl} alt="" className="h-12 w-9 shrink-0 rounded-sm object-cover" />
                        <div>
                          <p className="font-display font-semibold">{g.title}</p>
                          <p className="text-xs text-dim">/{g.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td text-dim">{g.categoryName ?? "—"}</td>
                    <td className="table-td font-display font-semibold">{money(g.priceCents)}</td>
                    <td className="table-td">{g.discountPct ? <span className="font-display font-semibold text-flare">−{g.discountPct}%</span> : <span className="text-dim">—</span>}</td>
                    <td className="table-td">
                      <span className="font-display font-semibold text-gold">{g.rating.toFixed(1)}</span>
                      <span className="text-xs text-dim"> ({g.ratingCount.toLocaleString()})</span>
                    </td>
                    <td className="table-td">
                      <div className="flex gap-1">
                        {g.featured && <span title="Featured" className="h-2.5 w-2.5 rotate-45 bg-neon" />}
                        {g.bestSeller && <span title="Best seller" className="h-2.5 w-2.5 rotate-45 bg-gold" />}
                        {g.isNew && <span title="New" className="h-2.5 w-2.5 rotate-45 bg-mint" />}
                        {!g.featured && !g.bestSeller && !g.isNew && <span className="text-dim">—</span>}
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEditor(g)} className="grid h-8 w-8 cursor-pointer place-items-center border border-edge text-dim transition-colors hover:border-neon/60 hover:text-neon" aria-label={`Edit ${g.title}`}>
                          <Icon name="dash" className="h-3.5 w-3.5" />
                        </button>
                        {confirmDelete?.kind === "game" && confirmDelete.id === g.id ? (
                          <button onClick={() => deleteGame(g.id)} disabled={busyId === g.id} className="btn-danger px-3! py-1.5! text-[11px]!">
                            {busyId === g.id ? <Spinner /> : "Confirm?"}
                          </button>
                        ) : (
                          <button onClick={() => setConfirmDelete({ kind: "game", id: g.id })} className="grid h-8 w-8 cursor-pointer place-items-center border border-edge text-dim transition-colors hover:border-flare/60 hover:text-flare" aria-label={`Delete ${g.title}`}>
                            <Icon name="trash" className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {games === null && <div className="p-10 text-center text-sm text-dim">Loading catalog…</div>}
          </div>
        </div>
      )}

      {/* ================= Orders ================= */}
      {tab === "orders" && (
        <div className="card-glass mt-8 overflow-x-auto chamfer">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-edge/70 bg-panel/60">
              <tr>
                <th className="table-th">Order</th>
                <th className="table-th">Customer</th>
                <th className="table-th">Date</th>
                <th className="table-th">Items</th>
                <th className="table-th">Total</th>
                <th className="table-th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge/40">
              {(orders ?? []).map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-neon/5">
                  <td className="table-td font-display font-semibold text-neon">{o.orderNumber}</td>
                  <td className="table-td">
                    <p>{o.customerName}</p>
                    <p className="text-xs text-dim">{o.email}</p>
                  </td>
                  <td className="table-td text-xs text-dim">{fmtDateTime(o.createdAt)}</td>
                  <td className="table-td">
                    <span className="font-display">{o.items.reduce((s, i) => s + i.quantity, 0)}</span>
                    <span className="text-xs text-dim"> ({o.items.map((i) => i.title).join(", ").slice(0, 34)}{o.items.map((i) => i.title).join(", ").length > 34 ? "…" : ""})</span>
                  </td>
                  <td className="table-td font-display font-bold">{money(o.totalCents)}</td>
                  <td className="table-td">
                    <select
                      value={o.status}
                      onChange={(e) => setOrderStatus(o.id, e.target.value)}
                      className="input w-auto! px-2.5! py-1.5! text-xs!"
                      aria-label={`Status for ${o.orderNumber}`}
                    >
                      {["processing", "shipped", "delivered", "cancelled"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders === null && <div className="p-10 text-center text-sm text-dim">Loading orders…</div>}
          {orders?.length === 0 && <div className="p-10 text-center text-sm text-dim">No orders yet.</div>}
        </div>
      )}

      {/* ================= Users ================= */}
      {tab === "users" && (
        <div className="card-glass mt-8 overflow-x-auto chamfer">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-edge/70 bg-panel/60">
              <tr>
                <th className="table-th">Player</th>
                <th className="table-th">Role</th>
                <th className="table-th">Orders</th>
                <th className="table-th">Lifetime spend</th>
                <th className="table-th">Joined</th>
                <th className="table-th text-right!">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge/40">
              {(userList ?? []).map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-neon/5">
                  <td className="table-td">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-xs font-bold text-void" style={{ background: `hsl(${u.hue} 90% 65%)` }}>
                        {u.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-display font-semibold">{u.name}</p>
                        <p className="text-xs text-dim">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-td">
                    <button
                      onClick={() => (u.id !== me.id ? toggleAdmin(u) : push("error", "You cannot change your own role"))}
                      role="switch"
                      aria-checked={u.isAdmin}
                      className={cx(
                        "relative h-6 w-11 cursor-pointer rounded-full border transition-colors",
                        u.isAdmin ? "border-volt/60 bg-volt/30" : "border-edge bg-panel",
                        u.id === me.id && "opacity-50"
                      )}
                      aria-label={`Toggle admin for ${u.name}`}
                    >
                      <span className={cx("absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all", u.isAdmin ? "left-[calc(100%-1.25rem)] bg-volt" : "left-0.5 bg-dim")} />
                    </button>
                  </td>
                  <td className="table-td font-display">{u.orderCount}</td>
                  <td className="table-td font-display font-semibold text-mint">{money(Number(u.spentCents))}</td>
                  <td className="table-td text-xs text-dim">{fmtDate(u.createdAt)}</td>
                  <td className="table-td">
                    <div className="flex justify-end">
                      {confirmDelete?.kind === "user" && confirmDelete.id === u.id ? (
                        <button onClick={() => deleteUser(u.id)} disabled={busyId === u.id} className="btn-danger px-3! py-1.5! text-[11px]!">
                          {busyId === u.id ? <Spinner /> : "Confirm delete?"}
                        </button>
                      ) : (
                        <button
                          onClick={() => (u.id !== me.id ? setConfirmDelete({ kind: "user", id: u.id }) : push("error", "You cannot delete your own account"))}
                          className={cx("grid h-8 w-8 cursor-pointer place-items-center border border-edge text-dim transition-colors hover:border-flare/60 hover:text-flare", u.id === me.id && "opacity-40")}
                          aria-label={`Delete ${u.name}`}
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {userList === null && <div className="p-10 text-center text-sm text-dim">Loading players…</div>}
        </div>
      )}

      {/* ================= Inbox ================= */}
      {tab === "inbox" && (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {(stats?.messages ?? []).length === 0 && (
            <div className="card-glass col-span-full p-10 text-center text-sm text-dim chamfer">Inbox zero. The grid is quiet.</div>
          )}
          {(stats?.messages ?? []).map((m) => (
            <div key={m.id} className="card-glass p-5 chamfer-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display font-semibold">{m.subject}</p>
                <span className="shrink-0 text-xs text-dim">{fmtDateTime(m.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-neon">
                {m.name} · {m.email}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-dim">{m.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* ================= Game editor modal ================= */}
      {editing && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={() => !saving && setEditing(null)}>
          <div className="card-glass animate-pop-in my-8 w-full max-w-2xl p-6 chamfer sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold tracking-wide uppercase">
                {editing === "new" ? "Publish new game" : `Edit — ${editing.title}`}
              </h2>
              <button onClick={() => setEditing(null)} aria-label="Close editor" className="grid h-9 w-9 cursor-pointer place-items-center border border-edge text-dim transition-colors hover:text-flare">
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
            <FieldError msg={formErr} />

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Title *</label>
                <input className="input" value={form.title} onChange={f("title")} placeholder="Neon Vanguard" />
              </div>
              <div>
                <label className="label">Category</label>
                <select className="input" value={form.categoryId} onChange={f("categoryId")}>
                  <option value="">— none —</option>
                  {cats.map((c) => (
                    <option key={c.slug} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Price ($)</label>
                  <input className="input" value={form.price} onChange={f("price")} inputMode="decimal" />
                </div>
                <div>
                  <label className="label">Discount %</label>
                  <input className="input" value={form.discountPct} onChange={f("discountPct")} inputMode="numeric" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Rating (0–5)</label>
                  <input className="input" value={form.rating} onChange={f("rating")} inputMode="decimal" />
                </div>
                <div>
                  <label className="label">Review count</label>
                  <input className="input" value={form.ratingCount} onChange={f("ratingCount")} inputMode="numeric" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Release year</label>
                  <input className="input" value={form.releaseYear} onChange={f("releaseYear")} inputMode="numeric" />
                </div>
                <div>
                  <label className="label">Accent color</label>
                  <input type="color" className="input h-11! cursor-pointer p-1!" value={form.accent} onChange={f("accent")} />
                </div>
              </div>
              <div>
                <label className="label">Developer</label>
                <input className="input" value={form.developer} onChange={f("developer")} />
              </div>
              <div>
                <label className="label">Publisher</label>
                <input className="input" value={form.publisher} onChange={f("publisher")} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Cover art</label>
                <div className="flex gap-3">
                  <img src={form.coverUrl} alt="Cover preview" className="h-20 w-15 shrink-0 rounded-sm border border-edge object-cover" />
                  <div className="grid flex-1 gap-2">
                    <select className="input py-2! text-xs!" value={COVERS.includes(form.coverUrl) ? form.coverUrl : "__custom"}
                      onChange={(e) => e.target.value !== "__custom" && setForm((p) => ({ ...p, coverUrl: e.target.value }))}>
                      {COVERS.map((c) => <option key={c} value={c}>{c.replace("/covers/", "").replace(".jpg", "")}</option>)}
                      <option value="__custom">Custom URL…</option>
                    </select>
                    <input className="input py-2! text-xs!" value={form.coverUrl} onChange={f("coverUrl")} placeholder="https://… or /covers/file.jpg" />
                  </div>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Tagline</label>
                <input className="input" value={form.tagline} onChange={f("tagline")} placeholder="One-liner shown on the hero" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Description</label>
                <textarea className="input min-h-24 resize-y" value={form.description} onChange={f("description")} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Platforms (comma separated)</label>
                <input className="input" value={form.platforms} onChange={f("platforms")} placeholder="PC, PS5, Xbox Series X" />
              </div>
              <div>
                <label className="label">Features (one per line)</label>
                <textarea className="input min-h-20 resize-y" value={form.features} onChange={f("features")} />
              </div>
              <div>
                <label className="label">Min specs (one per line)</label>
                <textarea className="input min-h-20 resize-y" value={form.minSpecs} onChange={f("minSpecs")} />
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                {([["featured", "Featured"], ["bestSeller", "Best seller"], ["isNew", "New arrival"]] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, [key]: !p[key] }))}
                    className={cx(
                      "chip cursor-pointer border transition-colors",
                      form[key] ? "border-neon/60 bg-neon/15 text-neon" : "border-edge bg-panel/60 text-dim"
                    )}
                  >
                    {form[key] && <Icon name="check" className="h-3 w-3" />}
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="btn-ghost">Cancel</button>
              <button onClick={saveGame} disabled={saving} className="btn-neon">
                {saving ? <Spinner /> : <Icon name="check" className="h-4 w-4" />}
                {editing === "new" ? "Publish game" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
