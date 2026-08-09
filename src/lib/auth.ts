// ============================================================
// GameVerse Store — cookie session auth helpers (server-side)
// ============================================================
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { and, eq, gt, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, cartItems, wishlistItems, type UserRow } from "@/db/schema";

export const SESSION_COOKIE = "gv_token";
export const GUEST_COOKIE = "gv_guest";
const SESSION_DAYS = 30;

/** Current authenticated user for this request (or null). */
export async function getSessionUser(): Promise<UserRow | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, token))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await db.delete(sessions).where(eq(sessions.token, token));
    return null;
  }
  return row.user;
}

/** Create a session + set the httpOnly cookie. */
export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(sessions).values({ token, userId, expiresAt });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Destroy the current session. */
export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  store.delete(SESSION_COOKIE);
}

/** Guest cart/wishlist token — created lazily on first use. */
export async function getGuestToken(): Promise<string> {
  const store = await cookies();
  const existing = store.get(GUEST_COOKIE)?.value;
  if (existing) return existing;
  const token = randomBytes(18).toString("hex");
  store.set(GUEST_COOKIE, token, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 400 * 86_400,
  });
  return token;
}

/** Owner identity for cart/wishlist operations. */
export async function resolveOwner(): Promise<{ userId: number | null; guestToken: string }> {
  const user = await getSessionUser();
  if (user) return { userId: user.id, guestToken: "" };
  return { userId: null, guestToken: await getGuestToken() };
}

/** After login/register, absorb the guest's cart & wishlist. */
export async function mergeGuestData(userId: number) {
  const store = await cookies();
  const guestToken = store.get(GUEST_COOKIE)?.value;
  if (!guestToken) return;

  // Cart: merge quantities where the game overlaps, move the rest.
  const [guestCart, userCart] = await Promise.all([
    db.select().from(cartItems).where(eq(cartItems.guestToken, guestToken)),
    db.select().from(cartItems).where(eq(cartItems.userId, userId)),
  ]);
  const userGames = new Map(userCart.map((c) => [c.gameId, c]));
  for (const gc of guestCart) {
    const mine = userGames.get(gc.gameId);
    if (mine) {
      await db.update(cartItems).set({ quantity: mine.quantity + gc.quantity }).where(eq(cartItems.id, mine.id));
    } else {
      await db.update(cartItems).set({ userId, guestToken: null }).where(eq(cartItems.id, gc.id));
    }
  }

  // Wishlist: keep user rows, drop duplicate guest rows, move unique ones.
  const [guestWish, userWish] = await Promise.all([
    db.select().from(wishlistItems).where(eq(wishlistItems.guestToken, guestToken)),
    db.select().from(wishlistItems).where(eq(wishlistItems.userId, userId)),
  ]);
  const owned = new Set(userWish.map((w) => w.gameId));
  const toMove = guestWish.filter((w) => !owned.has(w.gameId)).map((w) => w.id);
  if (toMove.length) {
    await db.update(wishlistItems).set({ userId, guestToken: null }).where(inArray(wishlistItems.id, toMove));
  }
  // remove any leftover duplicate guest rows
  await db.delete(wishlistItems).where(eq(wishlistItems.guestToken, guestToken));
  await db.delete(cartItems).where(eq(cartItems.guestToken, guestToken));
}
