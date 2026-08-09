// ============================================================
// /api/wishlist — GET list · POST {gameId} toggles an entry
// ============================================================
import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, games, wishlistItems } from "@/db/schema";
import { resolveOwner } from "@/lib/auth";
import { jsonError, toGameT } from "@/lib/server-utils";

export async function GET() {
  try {
    const owner = await resolveOwner();
    const where = owner.userId
      ? eq(wishlistItems.userId, owner.userId)
      : eq(wishlistItems.guestToken, owner.guestToken);
    const rows = await db
      .select({ w: wishlistItems, game: games, cat: categories })
      .from(wishlistItems)
      .innerJoin(games, eq(wishlistItems.gameId, games.id))
      .leftJoin(categories, eq(games.categoryId, categories.id))
      .where(where)
      .orderBy(desc(wishlistItems.addedAt));

    return Response.json({
      items: rows.map(({ game, cat }) => toGameT(game, cat)),
      ids: rows.map(({ w }) => w.gameId),
    });
  } catch {
    return Response.json({ items: [], ids: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const owner = await resolveOwner();
    const body = await req.json().catch(() => ({}));
    const gameId = Number(body.gameId);
    const gameRows = await db.select({ id: games.id }).from(games).where(eq(games.id, gameId)).limit(1);
    if (!gameRows.length) return jsonError("Game not found", 404);

    const where = owner.userId
      ? eq(wishlistItems.userId, owner.userId)
      : eq(wishlistItems.guestToken, owner.guestToken);

    const existing = await db
      .select()
      .from(wishlistItems)
      .where(and(where, eq(wishlistItems.gameId, gameId)))
      .limit(1);

    if (existing.length) {
      await db.delete(wishlistItems).where(eq(wishlistItems.id, existing[0].id));
      return Response.json({ active: false });
    }
    await db.insert(wishlistItems).values({
      userId: owner.userId,
      guestToken: owner.userId ? null : owner.guestToken,
      gameId,
    });
    return Response.json({ active: true });
  } catch {
    return Response.json({ active: false });
  }
}
