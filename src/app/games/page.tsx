"use client";
// ============================================================
// GameVerse Store — Games listing with search / filter / sort
// ============================================================
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameT } from "@/lib/types";
import { cx } from "@/lib/utils";
import GameCard from "@/components/GameCard";
import { Icon, Reveal } from "@/components/ui";

type CatT = { slug: string; name: string; accent: string; count: number };

const SORTS = [
  { v: "featured", label: "Featured" },
  { v: "rating", label: "Top rated" },
  { v: "new", label: "Newest" },
  { v: "discount", label: "Biggest discount" },
  { v: "price-asc", label: "Price: low → high" },
  { v: "price-desc", label: "Price: high → low" },
];

export default function GamesPage() {
  const [games, setGames] = useState<GameT[] | null>(null);
  const [cats, setCats] = useState<CatT[]>([]);
  const [wishIds, setWishIds] = useState<Set<number>>(new Set());
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [sale, setSale] = useState(false);
  const [maxPrice, setMaxPrice] = useState(70);
  const [sort, setSort] = useState("featured");
  const [mobileFilters, setMobileFilters] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read initial filters from URL
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setQ(sp.get("q") ?? "");
    setCat(sp.get("cat") ?? "");
    setSale(sp.get("sale") === "1");
    const mp = parseFloat(sp.get("maxPrice") ?? "");
    if (!Number.isNaN(mp)) setMaxPrice(mp);
    if (sp.get("sort")) setSort(sp.get("sort")!);
  }, []);

  // Wishlist ids (for heart state on cards)
  useEffect(() => {
    fetch("/api/wishlist")
      .then((r) => r.json())
      .then((d) => setWishIds(new Set(d.ids ?? [])))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (cat) sp.set("cat", cat);
    if (sale) sp.set("sale", "1");
    if (maxPrice < 70) sp.set("maxPrice", String(maxPrice));
    if (sort !== "featured") sp.set("sort", sort);
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `/games?${qs}` : "/games");
    try {
      const res = await fetch(`/api/games?${qs}`);
      const data = await res.json();
      setGames(data.games);
      setCats(data.categories);
    } catch {
      setGames([]);
    }
  }, [q, cat, sale, maxPrice, sort]);

  // Debounced fetch on filter change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(load, q ? 300 : 0);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [load, q]);

  const clearAll = () => {
    setQ("");
    setCat("");
    setSale(false);
    setMaxPrice(70);
    setSort("featured");
  };

  const hasFilters = q || cat || sale || maxPrice < 70;

  const sidebar = (
    <div className="card-glass p-5 chamfer-sm">
      <div className="relative">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title or studio…"
          aria-label="Search games"
          className="input pl-9!"
        />
        <Icon name="search" className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dim" />
      </div>

      <h3 className="label mt-6!">Category</h3>
      <div className="space-y-1">
        <button
          onClick={() => setCat("")}
          className={cx(
            "flex w-full cursor-pointer items-center justify-between rounded px-3 py-2 text-sm transition-colors",
            !cat ? "bg-neon/10 text-neon" : "text-dim hover:bg-panel hover:text-ink"
          )}
        >
          All games
        </button>
        {cats.map((c) => (
          <button
            key={c.slug}
            onClick={() => setCat(cat === c.slug ? "" : c.slug)}
            className={cx(
              "flex w-full cursor-pointer items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors",
              cat === c.slug ? "bg-neon/10 text-neon" : "text-dim hover:bg-panel hover:text-ink"
            )}
          >
            <span className="flex items-center gap-2.5">
              <span className="h-2 w-2 rotate-45" style={{ background: c.accent }} />
              {c.name}
            </span>
            <span className="font-display text-xs text-dim">{c.count}</span>
          </button>
        ))}
      </div>

      <h3 className="label mt-6!">Max price</h3>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={20}
          max={70}
          step={5}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full cursor-pointer"
          style={{ accentColor: "var(--color-neon)" }}
          aria-label="Maximum price"
        />
        <span className="w-14 shrink-0 text-right font-display text-sm font-semibold text-neon">
          {maxPrice >= 70 ? "$70+" : `$${maxPrice}`}
        </span>
      </div>

      <label className="mt-6 flex cursor-pointer items-center justify-between">
        <span className="text-sm text-dim">On sale only</span>
        <button
          role="switch"
          aria-checked={sale}
          onClick={() => setSale((v) => !v)}
          className={cx(
            "relative h-6 w-11 cursor-pointer rounded-full border transition-colors",
            sale ? "border-flare/60 bg-flare/30" : "border-edge bg-panel"
          )}
        >
          <span
            className={cx(
              "absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all",
              sale ? "left-[calc(100%-1.25rem)] bg-flare" : "left-0.5 bg-dim"
            )}
          />
        </button>
      </label>

      {hasFilters && (
        <button onClick={clearAll} className="btn-ghost mt-6 w-full py-2.5! text-xs!">
          <Icon name="x" className="h-3.5 w-3.5" />
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <div className="wrap py-12">
      <Reveal>
        <p className="section-eyebrow mb-2">// The armory</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
            Game <span className="text-neon text-glow">catalog</span>
          </h1>
          <div className="flex items-center gap-3">
            <span className="font-display text-xs tracking-widest text-dim uppercase">
              {games ? `${games.length} title${games.length === 1 ? "" : "s"}` : "Scanning…"}
            </span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto! py-2! text-xs!" aria-label="Sort games">
              {SORTS.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Sidebar (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-28">{sidebar}</div>
        </aside>

        <div>
          {/* Mobile filter toggle */}
          <button onClick={() => setMobileFilters((v) => !v)} className="btn-ghost mb-4 w-full lg:hidden">
            <Icon name="dash" className="h-4 w-4" />
            Filters {hasFilters ? "•" : ""}
          </button>
          {mobileFilters && <div className="mb-6 lg:hidden">{sidebar}</div>}

          {/* Grid */}
          {games === null ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[3/5.2]" />
              ))}
            </div>
          ) : games.length === 0 ? (
            <div className="card-glass flex flex-col items-center px-6 py-20 text-center chamfer">
              <Icon name="search" className="h-10 w-10 text-edge" />
              <h2 className="mt-4 font-display text-xl font-bold uppercase">No games found</h2>
              <p className="mt-2 max-w-sm text-sm text-dim">
                Nothing in the Verse matches that loadout. Loosen the filters and try again.
              </p>
              <button onClick={clearAll} className="btn-neon mt-6">
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {games.map((g, i) => (
                <div key={g.id} className="animate-pop-in" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <GameCard game={g} wishlisted={wishIds.has(g.id)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
