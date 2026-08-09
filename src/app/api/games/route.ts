// ============================================================
// GET /api/games — catalog with search / filter / sort
// Query: q, cat, sale, maxPrice, sort
// ============================================================
import { NextRequest } from "next/server";
import { and, asc, count, desc, eq, gt, ilike, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, games } from "@/db/schema";
import { toGameT } from "@/lib/server-utils";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const cat = sp.get("cat") ?? "";
    const sale = sp.get("sale") === "1";
    const maxPrice = parseFloat(sp.get("maxPrice") ?? "");
    const sort = sp.get("sort") ?? "featured";

    const conds: SQL[] = [];
    if (q) {
      const like = `%${q}%`;
      conds.push(sql`(${ilike(games.title, like)} OR ${ilike(games.developer, like)})`);
    }
    if (cat) conds.push(eq(categories.slug, cat));
    if (sale) conds.push(gt(games.discountPct, 0));
    if (!Number.isNaN(maxPrice) && maxPrice > 0) {
      conds.push(sql`(${games.priceCents} * (100 - ${games.discountPct}) / 100) <= ${Math.round(maxPrice * 100)}`);
    }

    const orderBy =
      sort === "price-asc"
        ? asc(sql`${games.priceCents} * (100 - ${games.discountPct}) / 100`)
        : sort === "price-desc"
          ? desc(sql`${games.priceCents} * (100 - ${games.discountPct}) / 100`)
          : sort === "rating"
            ? desc(games.rating)
            : sort === "new"
              ? desc(games.releaseYear)
              : sort === "discount"
                ? desc(games.discountPct)
                : sql`${games.featured} DESC, ${games.rating} DESC`;

    const rows = await db
      .select({ game: games, cat: categories })
      .from(games)
      .leftJoin(categories, eq(games.categoryId, categories.id))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(orderBy);

    const cats = await db
      .select({
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
        accent: categories.accent,
        count: count(games.id),
      })
      .from(categories)
      .leftJoin(games, eq(games.categoryId, categories.id))
      .groupBy(categories.id, categories.slug, categories.name, categories.accent);

    return Response.json({
      games: rows.map(({ game, cat: c }) => toGameT(game, c)),
      categories: cats,
      total: rows.length,
    });
  } catch {
    return Response.json({ games: [], categories: [], total: 0 });
  }
}
