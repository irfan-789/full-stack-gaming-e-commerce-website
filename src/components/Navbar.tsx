"use client";
// ============================================================
// GameVerse Store — responsive navbar
// Session state, live cart badge, search, user menu, mobile drawer
// ============================================================
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MeT } from "@/lib/types";
import { cx, emit, EVT_AUTH, EVT_CART } from "@/lib/utils";
import { Icon } from "./ui";
import { useToast } from "./ToastContext";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/games?sale=1", label: "Deals" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { push } = useToast();
  const [me, setMe] = useState<MeT | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);
  const [count, setCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [q, setQ] = useState("");
  const [bump, setBump] = useState(0);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setMe(data.user ?? null);
    } catch {
      setMe(null);
    } finally {
      setMeLoaded(true);
    }
  }, []);

  const refreshCount = useCallback(async () => {
    try {
      const res = await fetch("/api/cart/count");
      const data = await res.json();
      setCount((prev) => {
        if (data.count > prev) setBump((b) => b + 1);
        return data.count;
      });
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshCount();
    const onAuth = () => {
      refreshUser();
      refreshCount();
    };
    window.addEventListener(EVT_AUTH, onAuth);
    window.addEventListener(EVT_CART, refreshCount);
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener(EVT_AUTH, onAuth);
      window.removeEventListener(EVT_CART, refreshCount);
      window.removeEventListener("scroll", onScroll);
    };
  }, [refreshUser, refreshCount]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    router.push(query ? `/games?q=${encodeURIComponent(query)}` : "/games");
    setMobileOpen(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUserOpen(false);
    setMobileOpen(false);
    push("info", "Signed out. See you in the Verse.");
    emit(EVT_AUTH);
    router.push("/");
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href.split("?")[0]);

  return (
    <header className="sticky top-0 z-50">
      {/* Announcement strip */}
      <div className="border-b border-edge/60 bg-panel/80 backdrop-blur-md">
        <div className="wrap flex items-center justify-center gap-2 py-1.5 text-center">
          <Icon name="bolt" className="h-3.5 w-3.5 shrink-0 text-flare" />
          <p className="truncate font-display text-[11px] font-semibold tracking-[0.18em] text-dim uppercase">
            Neon Week Sale — <span className="text-flare">up to 50% off</span> select titles
          </p>
          <Link href="/games?sale=1" className="shrink-0 font-display text-[11px] font-semibold tracking-[0.18em] text-neon uppercase hover:underline">
            Shop →
          </Link>
        </div>
      </div>

      <nav
        className={cx(
          "border-b transition-all duration-300",
          scrolled || mobileOpen
            ? "border-edge/80 bg-void/85 backdrop-blur-xl shadow-[0_10px_40px_-18px_rgba(0,0,0,0.9)]"
            : "border-transparent bg-transparent"
        )}
      >
        <div className="wrap flex h-16 items-center gap-4 lg:gap-8">
          {/* Logo */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="GameVerse Store home">
            <span className="relative grid h-9 w-9 place-items-center chamfer-sm bg-neon/10 border border-neon/40 transition-shadow group-hover:shadow-[0_0_18px_rgba(0,224,255,0.45)]">
              <Icon name="gamepad" className="h-5 w-5 text-neon" />
            </span>
            <span className="font-display text-lg font-bold tracking-[0.14em]">
              GAME<span className="text-neon text-glow">VERSE</span>
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-7 lg:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={cx("nav-link", isActive(l.href) && "active")}>
                {l.label}
              </Link>
            ))}
          </div>

          {/* Search */}
          <form onSubmit={submitSearch} className="relative ml-auto hidden w-56 md:block xl:w-64">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search games…"
              aria-label="Search games"
              className="input py-2! pl-9! text-xs!"
            />
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dim" />
          </form>

          {/* Actions */}
          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            <Link
              href="/dashboard?tab=wishlist"
              aria-label="Wishlist"
              className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-md text-dim transition-colors hover:bg-panel hover:text-flare"
            >
              <Icon name="heart" className="h-5 w-5" />
            </Link>

            <Link
              href="/cart"
              aria-label={`Cart with ${count} items`}
              className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-md text-dim transition-colors hover:bg-panel hover:text-neon"
            >
              <Icon name="cart" className="h-5 w-5" />
              {count > 0 && (
                <span
                  key={bump}
                  className="animate-badge-bounce absolute top-0.5 right-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-flare px-1 font-display text-[10px] font-bold text-white"
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>

            {meLoaded && me ? (
              <div className="relative">
                <button
                  onClick={() => setUserOpen((v) => !v)}
                  className="ml-1 flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-panel"
                  aria-label="Account menu"
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full font-display text-xs font-bold text-void"
                    style={{ background: `hsl(${me.hue} 90% 65%)` }}
                  >
                    {me.name.slice(0, 1).toUpperCase()}
                  </span>
                  <Icon name="chevron" className={cx("h-4 w-4 text-dim transition-transform", userOpen && "rotate-180")} />
                </button>
                {userOpen && (
                  <>
                    <button className="fixed inset-0 z-40 cursor-default" onClick={() => setUserOpen(false)} aria-label="Close menu" />
                    <div className="card-glass animate-pop-in absolute top-full right-0 z-50 mt-2 w-52 overflow-hidden chamfer-sm">
                      <div className="border-b border-edge/70 px-4 py-3">
                        <p className="truncate font-display text-sm font-semibold">{me.name}</p>
                        <p className="truncate text-xs text-dim">{me.email}</p>
                      </div>
                      <div className="p-1.5">
                        {[
                          { href: "/dashboard", icon: "dash", label: "Dashboard" },
                          { href: "/orders", icon: "box", label: "Order history" },
                          ...(me.isAdmin ? [{ href: "/admin", icon: "shield", label: "Admin panel" }] : []),
                        ].map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setUserOpen(false)}
                            className="flex items-center gap-2.5 rounded px-2.5 py-2 text-sm text-dim transition-colors hover:bg-neon/10 hover:text-neon"
                          >
                            <Icon name={item.icon} className="h-4 w-4" />
                            {item.label}
                          </Link>
                        ))}
                        <button
                          onClick={logout}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded px-2.5 py-2 text-sm text-dim transition-colors hover:bg-flare/10 hover:text-flare"
                        >
                          <Icon name="logout" className="h-4 w-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link href={meLoaded ? "/login" : "#"} className="btn-ghost ml-1 hidden px-4! py-2! text-xs! sm:inline-flex">
                <Icon name="user" className="h-4 w-4" />
                Sign in
              </Link>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-md text-ink lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {mobileOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="animate-pop-in border-t border-edge/70 bg-void/95 px-4 pt-4 pb-6 backdrop-blur-xl lg:hidden">
            <form onSubmit={submitSearch} className="relative mb-4 md:hidden">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search games…"
                aria-label="Search games"
                className="input pl-9!"
              />
              <Icon name="search" className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dim" />
            </form>
            <div className="grid gap-1">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className={cx(
                    "rounded px-3 py-2.5 font-display text-sm font-semibold tracking-[0.12em] uppercase",
                    isActive(l.href) ? "bg-neon/10 text-neon" : "text-dim hover:bg-panel hover:text-ink"
                  )}
                >
                  {l.label}
                </Link>
              ))}
              {!me && (
                <div className="mt-3 flex gap-2">
                  <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-ghost flex-1 py-2.5! text-xs!">
                    Sign in
                  </Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-neon flex-1 py-2.5! text-xs!">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
