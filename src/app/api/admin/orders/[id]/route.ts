// PATCH /api/admin/orders/:id — update order status
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/server-utils";

const ALLOWED = ["processing", "shipped", "delivered", "cancelled"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin?.isAdmin) return jsonError("Admin access required", 403);
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const status = String(body.status ?? "");
  if (!ALLOWED.includes(status)) return jsonError("Invalid status", 422);

  const [order] = await db.update(orders).set({ status }).where(eq(orders.id, Number(id))).returning();
  if (!order) return jsonError("Order not found", 404);
  return Response.json({ order });
}
