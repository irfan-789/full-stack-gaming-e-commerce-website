// ============================================================
// GameVerse Store — server-only helpers (DB row -> JSON shapes)
// ============================================================
import fs from "fs";
import path from "path";
import type { InferSelectModel } from "drizzle-orm";
import type { GameT } from "./types";
import type { GameRow, CategoryRow } from "@/db/schema";

const FALLBACK_COVER_URL = "/covers/game-cover.svg";

export function normalizeCoverUrl(url: string | null | undefined): string {
  if (!url || typeof url !== "string") {
    return FALLBACK_COVER_URL;
  }

  const normalizedUrl = url.startsWith("/") ? url : `/${url}`;
  const publicPath = path.join(process.cwd(), "public", normalizedUrl.slice(1));

  try {
    if (fs.existsSync(publicPath)) {
      return normalizedUrl;
    }
  } catch {
    // ignore and use fallback
  }

  return FALLBACK_COVER_URL;
}

export function toGameT(g: GameRow, cat: CategoryRow | null): GameT {
  return {
    id: g.id,
    slug: g.slug,
    title: g.title,
    tagline: g.tagline,
    priceCents: g.priceCents,
    discountPct: g.discountPct,
    rating: g.rating,
    ratingCount: g.ratingCount,
    coverUrl: normalizeCoverUrl(g.coverUrl),
    accent: g.accent,
    featured: g.featured,
    bestSeller: g.bestSeller,
    isNew: g.isNew,
    releaseYear: g.releaseYear,
    developer: g.developer,
    publisher: g.publisher,
    platforms: g.platforms ?? [],
    categoryId: g.categoryId,
    categoryName: cat?.name ?? null,
    categorySlug: cat?.slug ?? null,
  };
}

/** Public user projection (never leaks password hashes). */
export function toMeT(u: {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  hue: number;
  createdAt: Date;
}) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    isAdmin: u.isAdmin,
    hue: u.hue,
    createdAt: u.createdAt.toISOString(),
  };
}

export function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function withDbFallback<T>(operation: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await operation();
  } catch {
    return fallback;
  }
}

export type HomeGameRow = {
  game: InferSelectModel<typeof import("@/db/schema").games>;
  cat: InferSelectModel<typeof import("@/db/schema").categories> | null;
};

export type HomeCategoryRow = {
  slug: string;
  name: string;
  tagline: string;
  accent: string;
  count: number;
};
