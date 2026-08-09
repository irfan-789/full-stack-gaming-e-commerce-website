require("dotenv").config({ path: ".env.local" });

const { Pool } = require("pg");

const statements = [
  `CREATE TABLE IF NOT EXISTS users (id serial PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, password_hash text NOT NULL, is_admin boolean NOT NULL DEFAULT false, hue integer NOT NULL DEFAULT 190, created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS sessions (token text PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamp NOT NULL, created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS categories (id serial PRIMARY KEY, slug text NOT NULL UNIQUE, name text NOT NULL, tagline text NOT NULL DEFAULT '', accent text NOT NULL DEFAULT '#00E0FF', icon text NOT NULL DEFAULT 'gamepad')`,
  `CREATE TABLE IF NOT EXISTS games (id serial PRIMARY KEY, slug text NOT NULL UNIQUE, title text NOT NULL, tagline text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', category_id integer REFERENCES categories(id) ON DELETE SET NULL, price_cents integer NOT NULL, discount_pct integer NOT NULL DEFAULT 0, rating double precision NOT NULL DEFAULT 0, rating_count integer NOT NULL DEFAULT 0, cover_url text NOT NULL DEFAULT '', accent text NOT NULL DEFAULT '#00E0FF', featured boolean NOT NULL DEFAULT false, best_seller boolean NOT NULL DEFAULT false, is_new boolean NOT NULL DEFAULT false, release_year integer NOT NULL DEFAULT 2025, developer text NOT NULL DEFAULT '', publisher text NOT NULL DEFAULT '', platforms text[] NOT NULL DEFAULT '{}', features text[] NOT NULL DEFAULT '{}', min_specs text[] NOT NULL DEFAULT '{}', created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS cart_items (id serial PRIMARY KEY, user_id integer REFERENCES users(id) ON DELETE CASCADE, guest_token text, game_id integer NOT NULL REFERENCES games(id) ON DELETE CASCADE, quantity integer NOT NULL DEFAULT 1, added_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS wishlist_items (id serial PRIMARY KEY, user_id integer REFERENCES users(id) ON DELETE CASCADE, guest_token text, game_id integer NOT NULL REFERENCES games(id) ON DELETE CASCADE, added_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, order_number text NOT NULL UNIQUE, subtotal_cents integer NOT NULL, discount_cents integer NOT NULL DEFAULT 0, tax_cents integer NOT NULL DEFAULT 0, total_cents integer NOT NULL, status text NOT NULL DEFAULT 'processing', payment_last4 text NOT NULL DEFAULT '', ship_name text NOT NULL DEFAULT '', ship_email text NOT NULL DEFAULT '', ship_address text NOT NULL DEFAULT '', ship_city text NOT NULL DEFAULT '', ship_zip text NOT NULL DEFAULT '', created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS order_items (id serial PRIMARY KEY, order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE, game_id integer REFERENCES games(id) ON DELETE SET NULL, title text NOT NULL, cover_url text NOT NULL DEFAULT '', unit_price_cents integer NOT NULL, quantity integer NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS messages (id serial PRIMARY KEY, name text NOT NULL, email text NOT NULL, subject text NOT NULL DEFAULT '', body text NOT NULL, created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cart_user_game_uq ON cart_items(user_id, game_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cart_guest_game_uq ON cart_items(guest_token, game_id)`,
  `CREATE INDEX IF NOT EXISTS cart_user_idx ON cart_items(user_id)`,
  `CREATE INDEX IF NOT EXISTS cart_guest_idx ON cart_items(guest_token)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wish_user_game_uq ON wishlist_items(user_id, game_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wish_guest_game_uq ON wishlist_items(guest_token, game_id)`,
  `CREATE INDEX IF NOT EXISTS wish_user_idx ON wishlist_items(user_id)`,
  `CREATE INDEX IF NOT EXISTS wish_guest_idx ON wishlist_items(guest_token)`,
  `CREATE INDEX IF NOT EXISTS games_category_idx ON games(category_id)`,
  `CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id)`,
  `CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id)`,
];

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    for (const statement of statements) await pool.query(statement);
    console.log("Database schema is ready");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
