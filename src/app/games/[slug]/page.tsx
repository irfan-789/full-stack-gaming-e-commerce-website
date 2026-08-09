// ============================================================
// GameVerse Store — Game details (server component)
// ============================================================
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { categories, games, wishlistItems } from "@/db/schema";
import { toGameT } from "@/lib/server-utils";
import { resolveOwner } from "@/lib/auth";
import { fmtDate } from "@/lib/utils";
import GameCard from "@/components/GameCard";
import ClientImage from "@/components/ClientImage";
import { Icon, Reveal, Stars } from "@/components/ui";
import DetailActions from "./Actions";

type Props = { params: Promise<{ slug: string }> };

async function getGame(slug: string) {
  const rows = await db
    .select({ game: games, cat: categories })
    .from(games)
    .leftJoin(categories, eq(games.categoryId, categories.id))
    .where(eq(games.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const row = await getGame(slug);
  if (!row) return { title: "Game not found" };
  return {
    title: row.game.title,
    description: row.game.tagline || row.game.description.slice(0, 150),
  };
}

export default async function GameDetailsPage({ params }: Props) {
  const { slug } = await params;
  const row = await getGame(slug);
  if (!row) notFound();
  const { game, cat } = row;

  const owner = await resolveOwner();
  const wishWhere = owner.userId
    ? and(eq(wishlistItems.userId, owner.userId), eq(wishlistItems.gameId, game.id))
    : and(eq(wishlistItems.guestToken, owner.guestToken), eq(wishlistItems.gameId, game.id));
  const wishRows = await db.select({ id: wishlistItems.id }).from(wishlistItems).where(wishWhere).limit(1);

  const related = await db
    .select({ game: games, cat: categories })
    .from(games)
    .leftJoin(categories, eq(games.categoryId, categories.id))
    .where(and(eq(games.categoryId, game.categoryId ?? -1), ne(games.id, game.id)))
    .orderBy(desc(games.rating))
    .limit(4);

  const gt = toGameT(game, cat);

  return (
    <div className="wrap py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 font-display text-[11px] tracking-[0.18em] text-dim uppercase">
        <Link href="/" className="transition-colors hover:text-neon">Home</Link>
        <span className="text-edge">/</span>
        <Link href="/games" className="transition-colors hover:text-neon">Games</Link>
        <span className="text-edge">/</span>
        {cat && (
          <>
            <Link href={`/games?cat=${cat.slug}`} className="transition-colors hover:text-neon">{cat.name}</Link>
            <span className="text-edge">/</span>
          </>
        )}
        <span className="truncate text-neon">{game.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,400px)_1fr]">
        {/* Cover */}
        <Reveal className="relative">
          <div
            className="animate-pulse-glow absolute -inset-6 rounded-full opacity-20 blur-3xl"
            style={{ background: game.accent }}
            aria-hidden
          />
          <div className="absolute -inset-2.5 rotate-2 border border-neon/25 chamfer" aria-hidden />
          <div className="game-card relative" style={{ pointerEvents: "none" }}>
            <ClientImage
              src={gt.coverUrl}
              alt={`${game.title} cover art`}
              className="aspect-[3/4] w-full object-cover"
            />
            {game.discountPct > 0 && (
              <span className="chip absolute top-4 left-4 bg-flare text-white shadow-[0_0_16px_rgba(255,61,129,0.5)]">
                <Icon name="bolt" className="h-3 w-3" />-{game.discountPct}%
              </span>
            )}
          </div>
        </Reveal>

        {/* Details */}
        <div>
          <Reveal>
            <div className="flex flex-wrap items-center gap-2">
              {cat && (
                <Link href={`/games?cat=${cat.slug}`} className="chip border bg-panel/60 transition-colors hover:text-neon" style={{ borderColor: `${cat.accent}66`, color: cat.accent }}>
                  <Icon name="gamepad" className="h-3 w-3" />
                  {cat.name}
                </Link>
              )}
              {game.isNew && <span className="chip bg-mint text-[#03210f]">New arrival</span>}
              {game.bestSeller && <span className="chip bg-gold text-[#241500]">Best seller</span>}
            </div>

            <h1 className="mt-4 font-display text-4xl leading-none font-bold tracking-tight uppercase sm:text-6xl">
              {game.title}
            </h1>
            <p className="mt-3 text-lg text-dim italic">“{game.tagline}”</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="flex items-center gap-2">
                <Stars rating={game.rating} />
                <b className="font-display text-base text-ink">{game.rating.toFixed(1)}</b>
                <span className="text-dim">{game.ratingCount.toLocaleString()} player reviews</span>
              </span>
            </div>

            {/* Meta grid */}
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden border border-edge/70 bg-edge/40 sm:grid-cols-4">
              {[
                ["Developer", game.developer],
                ["Publisher", game.publisher],
                ["Released", game.releaseYear],
                ["Added to store", fmtDate(game.createdAt)],
              ].map(([k, v]) => (
                <div key={k as string} className="bg-abyss/80 px-4 py-3">
                  <dt className="font-display text-[10px] tracking-[0.2em] text-dim uppercase">{k}</dt>
                  <dd className="mt-1 truncate text-sm font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {game.platforms.map((p) => (
                <span key={p} className="border border-edge bg-panel/70 px-2.5 py-1 font-display text-[10px] font-semibold tracking-widest text-dim uppercase">
                  {p}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120} className="mt-7">
            <DetailActions game={gt} wishlisted={wishRows.length > 0} />
          </Reveal>
        </div>
      </div>

      {/* Description + features + specs */}
      <div className="mt-14 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <Reveal>
          <h2 className="font-display text-2xl font-bold tracking-tight uppercase">
            About <span className="text-neon">this game</span>
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-dim">{game.description}</p>

          {game.features.length > 0 && (
            <>
              <h3 className="mt-8 font-display text-lg font-bold tracking-wide uppercase">Key features</h3>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {game.features.map((f) => (
                  <li key={f} className="card-glass flex items-start gap-3 px-4 py-3 text-sm chamfer-sm">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
                    <span className="text-ink/90">{f}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Reveal>

        {game.minSpecs.length > 0 && (
          <Reveal delay={100}>
            <h3 className="font-display text-lg font-bold tracking-wide uppercase">Minimum requirements</h3>
            <div className="card-glass scanlines relative mt-4 overflow-hidden chamfer-sm">
              <div className="flex items-center gap-1.5 border-b border-edge/70 bg-panel/70 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-flare/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-gold/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
                <span className="ml-2 font-display text-[10px] tracking-[0.2em] text-dim uppercase">system.scan</span>
              </div>
              <ul className="space-y-2.5 px-5 py-4 font-display text-[13px]">
                {game.minSpecs.map((s) => {
                  const [k, ...rest] = s.split(":");
                  return (
                    <li key={s} className="flex gap-2">
                      <span className="shrink-0 text-neon">›</span>
                      <span className="text-dim">
                        <b className="text-ink">{k}:</b>
                        {rest.join(":")}
                      </span>
                    </li>
                  );
                })}
                <li className="flex gap-2 pt-1">
                  <span className="shrink-0 text-mint">✓</span>
                  <span className="text-mint/80">compatibility check passed</span>
                </li>
              </ul>
            </div>
          </Reveal>
        )}
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <Reveal className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              More {cat?.name ?? ""} <span className="text-volt text-glow-volt">drops</span>
            </h2>
            <Link href={`/games?cat=${cat?.slug ?? ""}`} className="nav-link">
              View all →
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map(({ game: g, cat: c }) => (
              <GameCard key={g.id} game={toGameT(g, c)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
