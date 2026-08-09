// ============================================================
// /api/admin/games — GET all · POST create · PATCH update · DELETE
// ============================================================
import { NextRequest } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, games } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { clamp, slugify } from "@/lib/utils";
import { jsonError } from "@/lib/server-utils";

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user?.isAdmin) return null;
  return user;
}

export async function GET() {
  if (!(await requireAdmin())) return jsonError("Admin access required", 403);
  const rows = await db
    .select({ game: games, catName: categories.name })
    .from(games)
    .leftJoin(categories, eq(games.categoryId, categories.id))
    .orderBy(asc(games.id));
  return Response.json({
    games: rows.map(({ game, catName }) => ({ ...game, categoryName: catName })),
  });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return jsonError("Admin access required", 403);
  const body = await req.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  if (title.length < 2) return jsonError("Title is required", 422);

  // Unique slug (append -2, -3 … on collision)
  let slug = slugify(title);
  for (let i = 2; ; i++) {
    const dupe = await db.select({ id: games.id }).from(games).where(eq(games.slug, slug)).limit(1);
    if (!dupe.length) break;
    slug = `${slugify(title)}-${i}`;
  }

  const categoryId = body.categoryId ? Number(body.categoryId) : null;
  const [game] = await db
    .insert(games)
    .values({
      slug,
      title,
      tagline: String(body.tagline ?? "").trim(),
      description: String(body.description ?? "").trim(),
      categoryId,
      priceCents: clamp(Math.round(Number(body.priceCents) || 0), 0, 99_999_999),
      discountPct: clamp(Math.round(Number(body.discountPct) || 0), 0, 95),
      rating: clamp(Number(body.rating) || 4, 0, 5),
      ratingCount: Math.max(0, Math.round(Number(body.ratingCount) || 0)),
      coverUrl: String(body.coverUrl ?? "").trim() || "/covers/game-cover.svg",
      accent: String(body.accent ?? "#00E0FF"),
      featured: !!body.featured,
      bestSeller: !!body.bestSeller,
      isNew: !!body.isNew,
      releaseYear: clamp(Math.round(Number(body.releaseYear) || 2026), 1980, 2100),
      developer: String(body.developer ?? "").trim() || "GameVerse Originals",
      publisher: String(body.publisher ?? "").trim() || "GameVerse Originals",
      platforms: Array.isArray(body.platforms) ? body.platforms.map(String) : ["PC"],
      features: Array.isArray(body.features) ? body.features.map(String).filter(Boolean) : [],
      minSpecs: Array.isArray(body.minSpecs) ? body.minSpecs.map(String).filter(Boolean) : [],
    })
    .returning();
  return Response.json({ game });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) return jsonError("Admin access required", 403);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return jsonError("Missing id", 422);

  const patch: Record<string, unknown> = {};
  const fields = [
    "title", "tagline", "description", "coverUrl", "accent", "developer", "publisher",
  ] as const;
  for (const f of fields) if (f in body) patch[f] = String(body[f] ?? "").trim();
  const nums = { priceCents: "priceCents", discountPct: "discountPct", rating: "rating", ratingCount: "ratingCount", releaseYear: "releaseYear" } as const;
  for (const [k, col] of Object.entries(nums)) if (k in body) patch[col] = Number(body[k]);
  if ("discountPct" in patch) patch.discountPct = clamp(Math.round(Number(patch.discountPct)), 0, 95);
  if ("priceCents" in patch) patch.priceCents = clamp(Math.round(Number(patch.priceCents)), 0, 99_999_999);
  if ("rating" in patch) patch.rating = clamp(Number(patch.rating), 0, 5);
  if ("categoryId" in body) patch.categoryId = body.categoryId ? Number(body.categoryId) : null;
  for (const flag of ["featured", "bestSeller", "isNew"] as const) if (flag in body) patch[flag] = !!body[flag];
  for (const arr of ["platforms", "features", "minSpecs"] as const)
    if (arr in body) patch[arr] = Array.isArray(body[arr]) ? body[arr].map(String).filter(Boolean) : [];

  const [game] = await db.update(games).set(patch).where(eq(games.id, id)).returning();
  if (!game) return jsonError("Game not found", 404);
  return Response.json({ game });
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) return jsonError("Admin access required", 403);
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return jsonError("Missing id", 422);
  await db.delete(games).where(eq(games.id, id));
  return Response.json({ ok: true });
}
