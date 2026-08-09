// GET /api/cart/count — total quantity for navbar badge
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems } from "@/db/schema";
import { resolveOwner } from "@/lib/auth";

export async function GET() {
  try {
    const owner = await resolveOwner();
    const where = owner.userId ? eq(cartItems.userId, owner.userId) : eq(cartItems.guestToken, owner.guestToken);
    const [row] = await db
      .select({ total: sql<number>`COALESCE(SUM(${cartItems.quantity}), 0)` })
      .from(cartItems)
      .where(where);
    return Response.json({ count: Number(row?.total ?? 0) });
  } catch {
    return Response.json({ count: 0 });
  }
}
