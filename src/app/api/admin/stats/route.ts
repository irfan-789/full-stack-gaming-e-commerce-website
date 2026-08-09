// GET /api/admin/stats — dashboard KPIs + 7-day revenue chart
import { and, count, eq, gte, ne, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import { games, messages, orders, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/server-utils";

export async function GET() {
  const user = await getSessionUser();
  if (!user?.isAdmin) return jsonError("Admin access required", 403);

  const since = new Date(Date.now() - 6 * 86_400_000);
  since.setHours(0, 0, 0, 0);

  const [revenueRow, ordersCount, usersCount, gamesCount, msgCount] = await Promise.all([
    db
      .select({ total: sum(orders.totalCents), disc: sum(orders.discountCents) })
      .from(orders)
      .where(ne(orders.status, "cancelled")),
    db.select({ n: count() }).from(orders),
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(games),
    db.select({ n: count() }).from(messages),
  ]);

  // Daily revenue for the last 7 days
  const daily = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${orders.createdAt}), 'YYYY-MM-DD')`,
      revenue: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)`,
      orderCount: count(orders.id),
    })
    .from(orders)
    .where(and(gte(orders.createdAt, since), ne(orders.status, "cancelled")))
    .groupBy(sql`date_trunc('day', ${orders.createdAt})`);

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const chart = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const row = byDay.get(key);
    return {
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      revenue: Number(row?.revenue ?? 0),
      orders: Number(row?.orderCount ?? 0),
    };
  });

  const [recent, inbox] = await Promise.all([
    db
      .select({ order: orders, email: users.email })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .orderBy(sql`${orders.createdAt} DESC`)
      .limit(6),
    db.select().from(messages).orderBy(sql`${messages.createdAt} DESC`).limit(20),
  ]);

  return Response.json({
    revenue: Number(revenueRow[0]?.total ?? 0),
    discountsGiven: Number(revenueRow[0]?.disc ?? 0),
    orders: Number(ordersCount[0]?.n ?? 0),
    users: Number(usersCount[0]?.n ?? 0),
    games: Number(gamesCount[0]?.n ?? 0),
    messageCount: Number(msgCount[0]?.n ?? 0),
    chart,
    recentOrders: recent.map(({ order, email }) => ({ ...order, email })),
    messages: inbox,
  });
}
