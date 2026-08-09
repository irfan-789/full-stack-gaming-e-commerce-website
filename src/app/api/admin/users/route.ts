// ============================================================
// /api/admin/users — GET list · PATCH toggle admin · DELETE remove
// ============================================================
import { NextRequest } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/server-utils";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin?.isAdmin) return jsonError("Admin access required", 403);

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isAdmin: users.isAdmin,
      hue: users.hue,
      createdAt: users.createdAt,
      orderCount: sql<number>`COALESCE((SELECT COUNT(*) FROM ${orders} WHERE ${orders.userId} = ${users.id}), 0)`,
      spentCents: sql<number>`COALESCE((SELECT SUM(${orders.totalCents}) FROM ${orders} WHERE ${orders.userId} = ${users.id} AND ${orders.status} != 'cancelled'), 0)`,
    })
    .from(users)
    .orderBy(asc(users.id));

  return Response.json({ users: rows });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin?.isAdmin) return jsonError("Admin access required", 403);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return jsonError("Missing id", 422);
  if (id === admin.id) return jsonError("You cannot change your own role", 422);
  const [user] = await db
    .update(users)
    .set({ isAdmin: !!body.isAdmin })
    .where(eq(users.id, id))
    .returning({ id: users.id, isAdmin: users.isAdmin });
  return Response.json({ user });
}

export async function DELETE(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin?.isAdmin) return jsonError("Admin access required", 403);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return jsonError("Missing id", 422);
  if (id === admin.id) return jsonError("You cannot delete your own account", 422);
  await db.delete(users).where(eq(users.id, id));
  return Response.json({ ok: true });
}
