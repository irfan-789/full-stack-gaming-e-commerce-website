// ============================================================
// GameVerse Store — database schema (PostgreSQL via Drizzle ORM)
// Tables: users, sessions, categories, games, cart_items,
//         wishlist_items, orders, order_items, messages
// ============================================================
import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ---------- Users ----------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  hue: integer("hue").notNull().default(190), // avatar accent hue
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Auth sessions (cookie-backed) ----------
export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Categories ----------
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  accent: text("accent").notNull().default("#00E0FF"), // neon accent hex
  icon: text("icon").notNull().default("gamepad"), // icon key rendered in UI
});

// ---------- Games ----------
export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    tagline: text("tagline").notNull().default(""),
    description: text("description").notNull().default(""),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    priceCents: integer("price_cents").notNull(),
    discountPct: integer("discount_pct").notNull().default(0),
    rating: doublePrecision("rating").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    coverUrl: text("cover_url").notNull().default(""),
    accent: text("accent").notNull().default("#00E0FF"),
    featured: boolean("featured").notNull().default(false),
    bestSeller: boolean("best_seller").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    releaseYear: integer("release_year").notNull().default(2025),
    developer: text("developer").notNull().default(""),
    publisher: text("publisher").notNull().default(""),
    platforms: text("platforms").array().notNull().default([]),
    features: text("features").array().notNull().default([]),
    minSpecs: text("min_specs").array().notNull().default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("games_category_idx").on(t.categoryId)]
);

// ---------- Cart (supports logged-in users AND guests via token) ----------
export const cartItems = pgTable(
  "cart_items",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    guestToken: text("guest_token"),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("cart_user_game_uq").on(t.userId, t.gameId),
    uniqueIndex("cart_guest_game_uq").on(t.guestToken, t.gameId),
    index("cart_user_idx").on(t.userId),
    index("cart_guest_idx").on(t.guestToken),
  ]
);

// ---------- Wishlist ----------
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    guestToken: text("guest_token"),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("wish_user_game_uq").on(t.userId, t.gameId),
    uniqueIndex("wish_guest_game_uq").on(t.guestToken, t.gameId),
    index("wish_user_idx").on(t.userId),
    index("wish_guest_idx").on(t.guestToken),
  ]
);

// ---------- Orders ----------
export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderNumber: text("order_number").notNull().unique(),
    subtotalCents: integer("subtotal_cents").notNull(), // after discounts
    discountCents: integer("discount_cents").notNull().default(0),
    taxCents: integer("tax_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    status: text("status").notNull().default("processing"), // processing | shipped | delivered | cancelled
    paymentLast4: text("payment_last4").notNull().default(""),
    shipName: text("ship_name").notNull().default(""),
    shipEmail: text("ship_email").notNull().default(""),
    shipAddress: text("ship_address").notNull().default(""),
    shipCity: text("ship_city").notNull().default(""),
    shipZip: text("ship_zip").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("orders_user_idx").on(t.userId)]
);

// ---------- Order items (price snapshots survive catalog edits) ----------
export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    gameId: integer("game_id").references(() => games.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    coverUrl: text("cover_url").notNull().default(""),
    unitPriceCents: integer("unit_price_cents").notNull(), // discounted unit price
    quantity: integer("quantity").notNull().default(1),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

// ---------- Contact messages ----------
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull().default(""),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Shared row types ----------
export type GameRow = typeof games.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type UserRow = typeof users.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;

/** Unit price in cents after applying the discount percentage. */
export function unitPrice(g: { priceCents: number; discountPct: number }) {
  return Math.round((g.priceCents * (100 - g.discountPct)) / 100);
}
