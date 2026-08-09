// GET /api/orders/:id — order detail for its owner (or admin)
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { jsonError, normalizeCoverUrl } from "@/lib/server-utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return jsonError("Sign in first", 401);
  const { id } = await params;
  const numId = Number(id);

  const rows = await db.select().from(orders).where(eq(orders.id, numId)).limit(1);
  const order = rows[0];
  if (!order || (order.userId !== user.id && !user.isAdmin)) return jsonError("Order not found", 404);

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return Response.json({
    order: {
      ...order,
      items: items.map((item) => ({
        ...item,
        coverUrl: normalizeCoverUrl(item.coverUrl as string | null | undefined),
      })),
    },
  });
}
