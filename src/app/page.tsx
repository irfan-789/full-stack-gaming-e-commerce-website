// ============================================================
// GameVerse Store — Home page (server component)
// Featured hero · category strip · best sellers · deals · new drops
// ============================================================
import Link from "next/link";
import { desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, games } from "@/db/schema";
import { toGameT, withDbFallback, type HomeCategoryRow, type HomeGameRow } from "@/lib/server-utils";
import { money, discountUnit } from "@/lib/utils";
import GameCard from "@/components/GameCard";
import { Icon, Reveal, Stars } from "@/components/ui";
import { DealsCountdown, HeroActions, Ticker } from "@/components/HomeBits";

const CAT_ICONS: Record<string, string> = {
  action: "crosshair",
  rpg: "swords",
  racing: "flag",
  sports: "trophy",
  horror: "skull",
};

export default async function HomePage() {
  const fallbackHero: HomeGameRow[] = [];
  const fallbackBest: HomeGameRow[] = [];
  const fallbackDeals: HomeGameRow[] = [];
  const fallbackFresh: HomeGameRow[] = [];
  const fallbackCats: HomeCategoryRow[] = [];

  const [heroRow, bestRows, dealRows, freshRows, catRows] = await withDbFallback(
    async () =>
      Promise.all([
        db
          .select({ game: games, cat: categories })
          .from(games)
          .leftJoin(categories, eq(games.categoryId, categories.id))
          .where(eq(games.featured, true))
          .orderBy(desc(games.ratingCount))
          .limit(1),
        db
          .select({ game: games, cat: categories })
          .from(games)
          .leftJoin(categories, eq(games.categoryId, categories.id))
          .where(eq(games.bestSeller, true))
          .orderBy(desc(games.ratingCount))
          .limit(5),
        db
          .select({ game: games, cat: categories })
          .from(games)
          .leftJoin(categories, eq(games.categoryId, categories.id))
          .where(gt(games.discountPct, 0))
          .orderBy(desc(games.discountPct))
          .limit(4),
        db
          .select({ game: games, cat: categories })
          .from(games)
          .leftJoin(categories, eq(games.categoryId, categories.id))
          .where(eq(games.isNew, true))
          .orderBy(desc(games.releaseYear))
          .limit(4),
        db
          .select({
            slug: categories.slug,
            name: categories.name,
            tagline: categories.tagline,
            accent: categories.accent,
            count: sql<number>`COUNT(${games.id})`,
          })
          .from(categories)
          .leftJoin(games, eq(games.categoryId, categories.id))
          .groupBy(categories.slug, categories.name, categories.tagline, categories.accent),
      ]),
    [fallbackHero, fallbackBest, fallbackDeals, fallbackFresh, fallbackCats]
  );

  const hero = heroRow[0];
  const heroGame = hero ? toGameT(hero.game, hero.cat) : null;

  return (
    <>
      {/* ============ HERO: featured drop spotlight ============ */}
      <section className="scanlines relative overflow-hidden">
        <div className="hero-floor" aria-hidden />
        <div
          className="pointer-events-none absolute top-10 -left-32 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: hero?.game.accent ?? "#00E0FF" }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ background: "var(--color-volt)" }}
          aria-hidden
        />

        <div className="wrap relative grid items-center gap-12 pt-14 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
          {/* Left: copy */}
          <div>
            <Reveal>
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <span className="chip border border-neon/40 bg-neon/10 text-neon">
                  <Icon name="spark" className="h-3.5 w-3.5" />
                  Featured drop
                </span>
                {hero && hero.game.discountPct > 0 && (
                  <span className="chip bg-flare text-white">-{hero.game.discountPct}% this week</span>
                )}
              </div>
              <h1 className="font-display text-5xl leading-[0.95] font-bold tracking-tight uppercase sm:text-7xl">
                {hero ? (
                  <>
                    {hero.game.title.split(" ")[0]}
                    <br />
                    <span className="text-neon text-glow">{hero.game.title.split(" ").slice(1).join(" ")}</span>
                  </>
                ) : (
                  <>
                    Enter the <span className="text-neon text-glow">Verse</span>
                  </>
                )}
              </h1>
              {hero && (
                <>
                  <p className="mt-4 max-w-xl text-lg text-dim">{hero.game.tagline}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="flex items-center gap-2">
                      <Stars rating={hero.game.rating} />
                      <b className="font-display text-ink">{hero.game.rating.toFixed(1)}</b>
                      <span className="text-dim">({hero.game.ratingCount.toLocaleString()} reviews)</span>
                    </span>
                    <span className="chip border border-edge text-dim">{hero.cat?.name}</span>
                    <span className="flex gap-1.5">
                      {hero.game.platforms.slice(0, 3).map((p) => (
                        <span key={p} className="border border-edge bg-panel/70 px-2 py-0.5 font-display text-[10px] font-semibold text-dim">
                          {p}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="mt-6 flex items-end gap-4">
                    {hero.game.discountPct > 0 && (
                      <span className="pb-1 text-lg text-dim line-through">{money(hero.game.priceCents)}</span>
                    )}
                    <span className="font-display text-4xl font-bold text-mint">
                      {money(discountUnit(hero.game.priceCents, hero.game.discountPct))}
                    </span>
                  </div>
                  <div className="mt-7">
                    {heroGame && <HeroActions game={heroGame} />}
                  </div>
                </>
              )}
            </Reveal>
          </div>

          {/* Right: floating cover showcase */}
          {hero && (
            <Reveal delay={150} className="relative hidden sm:block">
              <div className="relative mx-auto w-[min(78%,380px)]">
                <div
                  className="animate-pulse-glow absolute -inset-8 rounded-full opacity-25 blur-3xl"
                  style={{ background: hero.game.accent }}
                  aria-hidden
                />
                <div className="absolute -inset-3 rotate-3 border border-neon/30 chamfer" aria-hidden />
                <div className="absolute -inset-3 -rotate-2 border border-volt/25 chamfer" aria-hidden />
                <div className="animate-floaty game-card relative" style={{ pointerEvents: "none" }}>
                  <img
                    src={heroGame?.coverUrl ?? "/covers/game-cover.svg"}
                    alt={`${hero?.game.title ?? "Featured game"} cover art`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
                <div className="card-glass animate-pop-in absolute top-6 -left-10 flex items-center gap-2 px-3 py-2 chamfer-sm">
                  <Icon name="download" className="h-4 w-4 text-neon" />
                  <span className="font-display text-[11px] font-semibold tracking-widest uppercase">Instant key</span>
                </div>
                <div className="card-glass absolute -right-8 bottom-10 flex items-center gap-2 px-3 py-2 chamfer-sm">
                  <Icon name="shield" className="h-4 w-4 text-mint" />
                  <span className="font-display text-[11px] font-semibold tracking-widest uppercase">Secure checkout</span>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      <Ticker />

      {/* ============ Categories ============ */}
      <section className="wrap mt-16">
        <Reveal className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="section-eyebrow mb-2">// Select your arena</p>
            <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">Browse by class</h2>
          </div>
          <Link href="/games" className="nav-link hidden sm:block">
            Full catalog →
          </Link>
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {catRows.map((c, i) => (
            <Reveal key={c.slug} delay={i * 70}>
              <Link
                href={`/games?cat=${c.slug}`}
                className="card-glass group relative block overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 chamfer-sm"
                style={{ borderTop: `2px solid ${c.accent}55` }}
              >
                <div
                  className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-30"
                  style={{ background: c.accent }}
                  aria-hidden
                />
                <Icon name={CAT_ICONS[c.slug] ?? "gamepad"} className="h-7 w-7" filled={false} />
                <span className="mt-4 block font-display text-base font-bold tracking-wide uppercase" style={{ color: c.accent }}>
                  {c.name}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-dim">{c.tagline}</span>
                <span className="mt-3 block font-display text-[10px] tracking-[0.2em] text-dim uppercase">
                  {c.count} titles →
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ Best sellers rail ============ */}
      <section className="mt-20">
        <div className="wrap mb-7 flex items-end justify-between gap-4">
          <Reveal>
            <p className="section-eyebrow mb-2">// Hall of fame</p>
            <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
              Best <span className="text-volt text-glow-volt">sellers</span>
            </h2>
          </Reveal>
          <Link href="/games?sort=rating" className="nav-link">
            Top rated →
          </Link>
        </div>
        <div className="wrap grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5 pb-4">
          {bestRows.map(({ game, cat }, i) => (
            <div key={game.id} className="w-full min-w-0">
              <GameCard game={toGameT(game, cat)} rank={i + 1} />
            </div>
          ))}
        </div>
      </section>

      {/* ============ Deals with countdown ============ */}
      <section className="wrap mt-20">
        <Reveal className="card-glass relative overflow-hidden p-6 chamfer sm:p-8">
          <div
            className="pointer-events-none absolute -top-24 right-10 h-64 w-64 rounded-full opacity-20 blur-3xl"
            style={{ background: "var(--color-flare)" }}
            aria-hidden
          />
          <div className="relative mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-xs font-semibold tracking-[0.3em] text-flare uppercase">// Neon Week sale</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
                Prices hit the <span className="text-flare">floor</span>
              </h2>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-display text-[10px] tracking-[0.24em] text-dim uppercase">Ends in</span>
              <DealsCountdown />
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {dealRows.map(({ game, cat }) => (
              <GameCard key={game.id} game={toGameT(game, cat)} />
            ))}
          </div>
          <div className="relative mt-7 text-center">
            <Link href="/games?sale=1" className="btn-ghost">
              <Icon name="bolt" className="h-4 w-4" />
              View all deals
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ============ New arrivals ============ */}
      <section className="wrap mt-20">
        <div className="mb-7 flex items-end justify-between gap-4">
          <Reveal>
            <p className="section-eyebrow mb-2">// Fresh spawn</p>
            <h2 className="font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
              New <span className="text-mint">arrivals</span>
            </h2>
          </Reveal>
          <Link href="/games?sort=new" className="nav-link">
            Latest drops →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {freshRows.map(({ game, cat }, i) => (
            <Reveal key={game.id} delay={i * 80}>
              <GameCard game={toGameT(game, cat)} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ CTA band ============ */}
      <section className="wrap mt-24">
        <Reveal className="card-glass relative overflow-hidden px-6 py-12 text-center chamfer sm:px-12">
          <div className="hero-floor opacity-60" aria-hidden />
          <div className="relative">
            <p className="section-eyebrow mb-3">// Player one, ready?</p>
            <h2 className="mx-auto max-w-2xl font-display text-3xl leading-tight font-bold tracking-tight uppercase sm:text-5xl">
              Your backlog deserves an <span className="text-neon text-glow">upgrade</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-dim">
              Create a free account to track orders, build wishlists and unlock member-only Neon Week pricing.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn-neon">
                <Icon name="user" className="h-4 w-4" />
                Create account
              </Link>
              <Link href="/games" className="btn-ghost">
                Browse catalog
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
