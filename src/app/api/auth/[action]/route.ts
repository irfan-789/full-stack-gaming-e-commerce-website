// ============================================================
// POST /api/auth/register | /api/auth/login | /api/auth/logout
// GET  /api/auth/me  ·  PATCH /api/auth/me (update name)
// ============================================================
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  getSessionUser,
  mergeGuestData,
} from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { EMAIL_RE } from "@/lib/utils";
import { jsonError, toMeT } from "@/lib/server-utils";

type Ctx = { params: Promise<{ action: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (action !== "me") return jsonError("Not found", 404);
  const user = await getSessionUser();
  return Response.json({ user: user ? toMeT(user) : null });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const { action } = await params;
    if (action !== "me") return jsonError("Not found", 404);
    const user = await getSessionUser();
    if (!user) return jsonError("Sign in first", 401);
    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim();
    if (name.length < 2 || name.length > 40) return jsonError("Name must be 2–40 characters", 422);
    const [updated] = await db.update(users).set({ name }).where(eq(users.id, user.id)).returning();
    return Response.json({ user: toMeT(updated) });
  } catch {
    return jsonError("Could not update profile", 500);
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const { action } = await params;
    const body = await req.json().catch(() => ({}));

    if (action === "logout") {
      await destroySession();
      return Response.json({ ok: true });
    }

    if (action === "login" || action === "register") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");

      if (!EMAIL_RE.test(email)) return jsonError("Enter a valid email address", 422);

      if (action === "register") {
        const name = String(body.name ?? "").trim();
        if (name.length < 2 || name.length > 40) return jsonError("Name must be 2–40 characters", 422);
        if (password.length < 6) return jsonError("Password must be at least 6 characters", 422);
        const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
        if (existing.length) return jsonError("An account with this email already exists", 409);
        const [user] = await db
          .insert(users)
          .values({ name, email, passwordHash: hashPassword(password), hue: Math.floor(Math.random() * 360) })
          .returning();
        await createSession(user.id);
        await mergeGuestData(user.id);
        return Response.json({ user: toMeT(user) });
      }

      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const user = rows[0];
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return jsonError("Invalid email or password", 401);
      }
      await createSession(user.id);
      await mergeGuestData(user.id);
      return Response.json({ user: toMeT(user) });
    }

    return jsonError("Not found", 404);
  } catch {
    return jsonError("Authentication unavailable", 500);
  }
}
