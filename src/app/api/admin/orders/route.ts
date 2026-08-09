// GET /api/admin/orders — every order with customer email
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/server-utils";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin?.isAdmin) return jsonError("Admin access required", 403);

  const rows = await db
    .select({ order: orders, email: users.email, name: users.name })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt));

  const items = rows.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.order.id)))
    : [];
  const byOrder = new Map<number, typeof items>();
  for (const it of items) {
    const arr = byOrder.get(it.orderId) ?? [];
    arr.push(it);
    byOrder.set(it.orderId, arr);
  }

  return Response.json({
    orders: rows.map(({ order, email, name }) => ({
      ...order,
      email,
      customerName: name,
      items: byOrder.get(order.id) ?? [],
    })),
  });
}
