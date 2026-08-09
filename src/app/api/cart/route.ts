// ============================================================
// /api/cart — GET list · POST add · PATCH quantity · DELETE remove
// Works for logged-in users and guests (guest cookie token).
// ============================================================
import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, categories, games } from "@/db/schema";
import { resolveOwner } from "@/lib/auth";
import { clamp } from "@/lib/utils";
import { jsonError, toGameT } from "@/lib/server-utils";

function ownerWhere(owner: { userId: number | null; guestToken: string }) {
  return owner.userId ? eq(cartItems.userId, owner.userId) : eq(cartItems.guestToken, owner.guestToken);
}

export async function GET() {
  try {
    const owner = await resolveOwner();
    const rows = await db
      .select({ item: cartItems, game: games, cat: categories })
      .from(cartItems)
      .innerJoin(games, eq(cartItems.gameId, games.id))
      .leftJoin(categories, eq(games.categoryId, categories.id))
      .where(ownerWhere(owner))
      .orderBy(desc(cartItems.addedAt));

    return Response.json({
      items: rows.map(({ item, game, cat }) => ({
        id: item.id,
        quantity: item.quantity,
        game: toGameT(game, cat),
      })),
    });
  } catch {
    return Response.json({ items: [] });
  }
}

export async function POST(req: NextRequest) {
  const owner = await resolveOwner();
  const body = await req.json().catch(() => ({}));
  const gameId = Number(body.gameId);
  const qty = clamp(Number(body.quantity) || 1, 1, 99);

  const gameRows = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  if (!gameRows.length) return jsonError("Game not found", 404);

  const existing = await db
    .select()
    .from(cartItems)
    .where(and(ownerWhere(owner), eq(cartItems.gameId, gameId)))
    .limit(1);

  if (existing.length) {
    await db
      .update(cartItems)
      .set({ quantity: clamp(existing[0].quantity + qty, 1, 99) })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({
      userId: owner.userId,
      guestToken: owner.userId ? null : owner.guestToken,
      gameId,
      quantity: qty,
    });
  }
  return Response.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const owner = await resolveOwner();
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const quantity = clamp(Number(body.quantity), 1, 99);
  if (!id || Number.isNaN(quantity)) return jsonError("Invalid payload", 422);

  const rows = await db.select().from(cartItems).where(and(ownerWhere(owner), eq(cartItems.id, id))).limit(1);
  if (!rows.length) return jsonError("Cart item not found", 404);
  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, id));
  return Response.json({ ok: true, quantity });
}

export async function DELETE(req: NextRequest) {
  const owner = await resolveOwner();
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return jsonError("Invalid payload", 422);
  const rows = await db.select().from(cartItems).where(and(ownerWhere(owner), eq(cartItems.id, id))).limit(1);
  if (!rows.length) return jsonError("Cart item not found", 404);
  await db.delete(cartItems).where(eq(cartItems.id, id));
  return Response.json({ ok: true });
}
