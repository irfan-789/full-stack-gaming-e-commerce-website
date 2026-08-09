// ============================================================
// /api/orders — GET user's orders · POST place order (checkout)
// ============================================================
import { NextRequest } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, games, orderItems, orders, unitPrice } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { EMAIL_RE } from "@/lib/utils";
import { jsonError, normalizeCoverUrl } from "@/lib/server-utils";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in first", 401);

  const list = await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt));
  if (!list.length) return Response.json({ orders: [] });

  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map((o) => o.id)));
  const byOrder = new Map<number, typeof items>();
  for (const it of items) {
    const arr = byOrder.get(it.orderId) ?? [];
    arr.push(it);
    byOrder.set(it.orderId, arr);
  }

  return Response.json({
    orders: list.map((o) => ({
      ...o,
      items: (byOrder.get(o.id) ?? []).map((item) => ({
        ...item,
        coverUrl: normalizeCoverUrl(item.coverUrl as string | null | undefined),
      })),
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in to check out", 401);

  const body = await req.json().catch(() => ({}));
  const shipName = String(body.shipName ?? "").trim();
  const shipEmail = String(body.shipEmail ?? "").trim().toLowerCase();
  const shipAddress = String(body.shipAddress ?? "").trim();
  const shipCity = String(body.shipCity ?? "").trim();
  const shipZip = String(body.shipZip ?? "").trim();
  const last4 = String(body.paymentLast4 ?? "");

  if (shipName.length < 2) return jsonError("Full name is required", 422);
  if (!EMAIL_RE.test(shipEmail)) return jsonError("Valid email is required", 422);
  if (shipAddress.length < 5) return jsonError("Delivery address is required", 422);
  if (shipCity.length < 2) return jsonError("City is required", 422);
  if (!/^[0-9A-Za-z -]{3,10}$/.test(shipZip)) return jsonError("ZIP / postcode looks invalid", 422);
  if (!/^\d{4}$/.test(last4)) return jsonError("Card details invalid", 422);

  // Server-authoritative cart snapshot
  const cart = await db
    .select({ item: cartItems, game: games })
    .from(cartItems)
    .innerJoin(games, eq(cartItems.gameId, games.id))
    .where(eq(cartItems.userId, user.id));
  if (!cart.length) return jsonError("Your cart is empty", 400);

  let subtotal = 0;
  let discount = 0;
  for (const { item, game } of cart) {
    const unit = unitPrice(game);
    subtotal += unit * item.quantity;
    discount += (game.priceCents - unit) * item.quantity;
  }
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + tax;
  const orderNumber =
    "GV-" + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).toUpperCase().slice(2, 5);

  const [order] = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(orders)
      .values({
        userId: user.id,
        orderNumber,
        subtotalCents: subtotal,
        discountCents: discount,
        taxCents: tax,
        totalCents: total,
        status: "processing",
        paymentLast4: last4,
        shipName,
        shipEmail,
        shipAddress,
        shipCity,
        shipZip,
      })
      .returning();
    await tx.insert(orderItems).values(
      cart.map(({ item, game }) => ({
        orderId: created.id,
        gameId: game.id,
        title: game.title,
        coverUrl: normalizeCoverUrl(game.coverUrl),
        unitPriceCents: unitPrice(game),
        quantity: item.quantity,
      }))
    );
    await tx.delete(cartItems).where(eq(cartItems.userId, user.id));
    return [created];
  });

  return Response.json({ id: order.id, orderNumber, totalCents: total });
}
