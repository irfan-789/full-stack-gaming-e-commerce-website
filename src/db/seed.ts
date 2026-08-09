// ============================================================
// GameVerse Store — database seed
// Run with: npx tsx src/db/seed.ts
// Idempotent: wipes demo tables and re-inserts fresh data.
// ============================================================
import "dotenv/config";
import { db } from "./index";
import {
  users,
  sessions,
  categories,
  games,
  cartItems,
  wishlistItems,
  orders,
  orderItems,
  messages,
  unitPrice,
} from "./schema";
import { hashPassword } from "../lib/password";

const SPECS = [
  "OS: Windows 10 64-bit",
  "CPU: Intel Core i5-9600K / Ryzen 5 3600",
  "GPU: NVIDIA GTX 1660 Super / RX 5600 XT",
  "RAM: 16 GB",
  "Storage: 60 GB SSD",
];

const CATS = [
  { slug: "action", name: "Action", icon: "crosshair", accent: "#00E0FF", tagline: "Reflex-forged combat and explosive set pieces." },
  { slug: "rpg", name: "RPG", icon: "swords", accent: "#9B5CFF", tagline: "Deep builds, deeper lore, destinies to forge." },
  { slug: "racing", name: "Racing", icon: "flag", accent: "#FF3D81", tagline: "Chase the apex at 300 km/h neon." },
  { slug: "sports", name: "Sports", icon: "trophy", accent: "#3DDC97", tagline: "Stadium lights and ladder glory." },
  { slug: "horror", name: "Horror", icon: "skull", accent: "#C77DFF", tagline: "Things that watch back from the dark." },
];

type SeedGame = {
  slug: string; title: string; cat: string; price: number; disc: number;
  rating: number; count: number; year: number; dev: string; pub: string;
  cover: string; accent: string; tagline: string; desc: string;
  featured?: boolean; best?: boolean; fresh?: boolean; platforms: string[]; features: string[];
};

const GAMES: SeedGame[] = [
  {
    slug: "neon-vanguard", title: "Neon Vanguard", cat: "action", price: 5999, disc: 20,
    rating: 4.8, count: 12842, year: 2025, dev: "Pulsefire Studios", pub: "GameVerse Originals",
    cover: "/covers/game-cover.svg", accent: "#00E0FF",
    tagline: "The city runs on data. You run on vengeance.",
    desc: "Jack into Meridian City as Kael-7, a rogue enforcer hunting the syndicate that erased his squad from the net. Chain wall-runs, optic-camo takedowns and smart-bullet ballets through a rain-slicked megacity that reacts to every choice you make. Every run rewrites the city's data-grid — and its ending.",
    featured: true, best: true, platforms: ["PC", "PS5", "Xbox Series X"],
    features: ["Branching cyber-noir campaign with 6 endings", "Optic-camo stealth and bullet-time gunplay", "Fully reactive open megacity with dynamic districts", "Synthwave OST by award-winning composer VELA", "Photo mode with ray-traced neon reflections"],
  },
  {
    slug: "iron-tempest", title: "Iron Tempest", cat: "action", price: 4999, disc: 0,
    rating: 4.3, count: 5217, year: 2024, dev: "Forgeline Interactive", pub: "Forgeline Interactive",
    cover: "/covers/game-cover.svg", accent: "#FF8A3D",
    tagline: "Sixty tons of justice, one pilot with nothing left to lose.",
    desc: "Pilot the last functioning war-mech of a fallen battalion across storm-wracked battlefields. Tear through armored columns, brace against artillery storms and salvage enemy tech mid-fight to rebuild your rig into a walking fortress. The storm never stops — neither do you.",
    best: false, platforms: ["PC", "PS5", "Xbox Series X"],
    features: ["Deep mech customization with 200+ salvage parts", "Destructible battlefields with real crater physics", "Co-op campaign for two pilots", "Dynamic weather that reshapes every engagement"],
  },
  {
    slug: "aetherfall", title: "Aetherfall", cat: "rpg", price: 6999, disc: 0,
    rating: 4.9, count: 18930, year: 2025, dev: "Moonveil Arts", pub: "Moonveil Arts",
    cover: "/covers/game-cover.svg", accent: "#64F4AC",
    tagline: "The sky is falling. Catch it.",
    desc: "The floating realm of Caelond is sinking into the sea of clouds, island by island. As the last Aetherweaver, bind ancient spirits to your staff, rebuild shattered sky-bridges and choose which islands — and which people — deserve to stay aloft. A 90-hour epic where every spell has a memory.",
    featured: true, best: true, platforms: ["PC", "PS5", "Xbox Series X", "Switch 2"],
    features: ["90+ hour handcrafted open sky-realm", "Spirit-binding magic with 120 combinable spells", "Faction system — every island you save tips the balance", "Orchestral score recorded in Reykjavík"],
  },
  {
    slug: "crimson-oath", title: "Crimson Oath", cat: "rpg", price: 5499, disc: 15,
    rating: 4.7, count: 9410, year: 2023, dev: "Emberworks", pub: "Blackiron Publishing",
    cover: "/covers/game-cover.svg", accent: "#FF4655",
    tagline: "Sworn in blood. Redeemed in ash.",
    desc: "A fallen knight's pilgrimage through a kingdom that burned its own gods. Methodical, punishing combat built on a stamina-and-oath system: break your vows for power, keep them for grace. Bosses remember how you fought — and adapt.",
    best: true, platforms: ["PC", "PS5", "Xbox Series X"],
    features: ["Oath system — power vs. grace playstyles", "38 bosses with adaptive move-sets", "Interconnected world with 14 hidden catacombs", "New Game+ with remixed encounters"],
  },
  {
    slug: "velocity-zero", title: "Velocity Zero", cat: "racing", price: 3999, disc: 25,
    rating: 4.6, count: 7812, year: 2024, dev: "Redshift Games", pub: "Redshift Games",
    cover: "/covers/game-cover.svg", accent: "#B16CFF",
    tagline: "Gravity is a suggestion.",
    desc: "Anti-gr racing at the edge of physics. Thread magnetic tunnels, ride collapsing sky-rails and weaponize your slipstream across 32 courses suspended over a neon Earth. At 800 km/h, the world becomes light — and you become faster.",
    featured: true, best: true, platforms: ["PC", "PS5", "Xbox Series X", "Switch 2"],
    features: ["32 anti-gravity circuits with vertical routing", "800 km/h top speed with slipstream combat", "30-player cross-platform leagues", "Course editor with ghost sharing"],
  },
  {
    slug: "drift-kings-apex", title: "Drift Kings: Apex", cat: "racing", price: 4499, disc: 10,
    rating: 4.2, count: 3106, year: 2026, dev: "Torque Labs", pub: "Torque Labs",
    cover: "/covers/game-cover.svg", accent: "#FF3D81",
    tagline: "Tandem or nothing.",
    desc: "The underground doesn't race for trophies — it races for streets. Build a drift machine from a rusted shell, tune it bolt by bolt, and challenge district kings in tandem battles where style scores as hard as speed. Tokyo at 2 a.m. has never looked this dangerous.",
    fresh: true, platforms: ["PC", "PS5"],
    features: ["Bolt-level car building with 900+ parts", "Tandem drift duels with style judging", "Living night city with police heat system", "Weekly community livery contests"],
  },
  {
    slug: "pro-league-26", title: "Pro League 26", cat: "sports", price: 5999, disc: 0,
    rating: 4.4, count: 15320, year: 2026, dev: "Stadium Nine", pub: "Stadium Nine",
    cover: "/covers/game-cover.svg", accent: "#3DDC97",
    tagline: "Every touch tells a story.",
    desc: "The beautiful game, rebuilt from the turf up. HyperMotion capture across 40 real leagues, a narrative career mode that follows one wonderkid from favela pitches to Champions nights, and weather that changes how the ball truly moves.",
    fresh: true, platforms: ["PC", "PS5", "Xbox Series X"],
    features: ["40 licensed leagues, 700+ clubs", "Wonderkid narrative career with off-pitch choices", "Real-time weather ball physics", "5v5 Volta street tournaments"],
  },
  {
    slug: "slam-city-hoops", title: "Slam City Hoops", cat: "sports", price: 3499, disc: 40,
    rating: 4.1, count: 2980, year: 2023, dev: "Halfcourt Arcade", pub: "Halfcourt Arcade",
    cover: "/covers/game-cover.svg", accent: "#FFB03D",
    tagline: "Street rules. No referees. All highlight reel.",
    desc: "Arcade hoops turned up to eleven. Three-on-three streetball across rooftops, subways and neon boardwalks, where every dunk charges your crew's heat meter and the city itself starts watching. Graffiti your legacy one posterized defender at a time.",
    platforms: ["PC", "PS5", "Xbox Series X", "Switch 2"],
    features: ["Rooftop-to-subway streetball arenas", "Heat-meter dunk system with crew abilities", "Local & online 3v3 with crossplay", "Full character and court customization"],
  },
  {
    slug: "the-hollow-signal", title: "The Hollow Signal", cat: "horror", price: 2999, disc: 0,
    rating: 4.7, count: 6451, year: 2025, dev: "Static Bloom", pub: "Static Bloom",
    cover: "/covers/game-cover.svg", accent: "#8AFF6B",
    tagline: "Channel 0 is broadcasting. It knows you're watching.",
    desc: "1987. A late-night TV station went dark mid-broadcast — with the doors locked from the inside. As the overnight technician, retune the station room by room, decode the static, and keep the signal alive until dawn. Whatever is in the test pattern does not want the sun to rise.",
    fresh: true, platforms: ["PC", "PS5"],
    features: ["Analog-horror puzzles built on real CRT tech", "Signal sanity meter — the static gets inside you", "Procedural broadcast glitches, no two nights alike", "Binaural audio designed for headphones"],
  },
  {
    slug: "dread-manor", title: "Dread Manor", cat: "horror", price: 2499, disc: 50,
    rating: 4.5, count: 8233, year: 2022, dev: "Nocturne Forge", pub: "Nocturne Forge",
    cover: "/covers/game-cover.svg", accent: "#C77DFF",
    tagline: "The house remembers everyone it has eaten.",
    desc: "An inheritance, a hilltop manor, and a family tree with pruned branches. Explore a Gothic estate that rearranges itself when you blink, barter with the thing in the walls, and uncover why every portrait in the hall is missing its eyes. Survival is negotiable. Escape is not.",
    best: true, platforms: ["PC", "PS5", "Xbox Series X"],
    features: ["Self-rearranging manor with 60+ rooms", "Bargaining system with the entity in the walls", "Candle-light stealth — darkness is a resource", "Three cursed endings"],
  },
];

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

async function main() {
  console.log("Seeding GameVerse Store…");

  // Clean slate (order matters for FK constraints)
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(cartItems);
  await db.delete(wishlistItems);
  await db.delete(sessions);
  await db.delete(messages);
  await db.delete(games);
  await db.delete(categories);
  await db.delete(users);

  // ---------- Users ----------
  const adminId = 1;
  await db.insert(users).values([
    { id: adminId, name: "Ava Sterling", email: "admin@gameverse.gg", passwordHash: hashPassword("admin123"), isAdmin: true, hue: 190 },
    { id: 2, name: "Dorian Vale", email: "demo@gameverse.gg", passwordHash: hashPassword("demo123"), hue: 265 },
    { id: 3, name: "Kira Tanaka", email: "kira@example.com", passwordHash: hashPassword("password123"), hue: 330 },
    { id: 4, name: "Marcus Webb", email: "marcus@example.com", passwordHash: hashPassword("password123"), hue: 150 },
    { id: 5, name: "Lena Fischer", email: "lena@example.com", passwordHash: hashPassword("password123"), hue: 35 },
  ]);

  // ---------- Categories ----------
  await db.insert(categories).values(CATS);

  // ---------- Games ----------
  const catBySlug = new Map(CATS.map((c, i) => [c.slug, i + 1]));
  const inserted = [];
  for (let i = 0; i < GAMES.length; i++) {
    const g = GAMES[i];
    const [row] = await db
      .insert(games)
      .values({
        id: i + 1,
        slug: g.slug,
        title: g.title,
        tagline: g.tagline,
        description: g.desc,
        categoryId: catBySlug.get(g.cat) ?? null,
        priceCents: g.price,
        discountPct: g.disc,
        rating: g.rating,
        ratingCount: g.count,
        coverUrl: g.cover,
        accent: g.accent,
        featured: !!g.featured,
        bestSeller: !!g.best,
        isNew: !!g.fresh,
        releaseYear: g.year,
        developer: g.dev,
        publisher: g.pub,
        platforms: g.platforms,
        features: g.features,
        minSpecs: SPECS,
      })
      .returning();
    inserted.push(row);
  }
  const gameBySlug = new Map(inserted.map((g) => [g.slug, g]));

  // ---------- Demo orders for Dorian (user 2) ----------
  const mkOrder = async (
    num: string,
    day: number,
    status: string,
    lines: Array<[string, number]>,
    last4: string
  ) => {
    let subtotal = 0;
    let discount = 0;
    const items = lines.map(([slug, qty]) => {
      const g = gameBySlug.get(slug)!;
      const unit = unitPrice(g);
      subtotal += unit * qty;
      discount += (g.priceCents - unit) * qty;
      return { g, qty, unit };
    });
    const tax = Math.round(subtotal * 0.08);
    const [order] = await db
      .insert(orders)
      .values({
        userId: 2,
        orderNumber: num,
        subtotalCents: subtotal,
        discountCents: discount,
        taxCents: tax,
        totalCents: subtotal + tax,
        status,
        paymentLast4: last4,
        shipName: "Dorian Vale",
        shipEmail: "demo@gameverse.gg",
        shipAddress: "88 Circuit Avenue",
        shipCity: "Neo Harbor",
        shipZip: "90210",
        createdAt: daysAgo(day),
      })
      .returning();
    await db.insert(orderItems).values(
      items.map(({ g, qty, unit }) => ({
        orderId: order.id,
        gameId: g.id,
        title: g.title,
        coverUrl: g.coverUrl,
        unitPriceCents: unit,
        quantity: qty,
      }))
    );
    return order;
  };

  await mkOrder("GV-8H2K41", 12, "delivered", [["neon-vanguard", 1], ["velocity-zero", 1]], "4242");
  await mkOrder("GV-9QX1Z8", 6, "delivered", [["crimson-oath", 1]], "4242");
  await mkOrder("GV-A4T77M", 2, "shipped", [["dread-manor", 2], ["pro-league-26", 1]], "1881");
  await mkOrder("GV-BZ03PL", 0, "processing", [["aetherfall", 1]], "1881");

  // ---------- Demo wishlist ----------
  await db.insert(wishlistItems).values([
    { userId: 2, gameId: gameBySlug.get("the-hollow-signal")!.id },
    { userId: 2, gameId: gameBySlug.get("drift-kings-apex")!.id },
    { userId: 2, gameId: gameBySlug.get("slam-city-hoops")!.id },
  ]);

  // ---------- Demo contact messages ----------
  await db.insert(messages).values([
    {
      name: "Priya Nair",
      email: "priya@example.com",
      subject: "Region unlock question",
      body: "Hey! If I buy Velocity Zero on the store, is the anti-gr league cross-region? My squad is split between EU and NA and we want to race together this weekend.",
      createdAt: daysAgo(3),
    },
    {
      name: "Tom Okafor",
      email: "tom.o@example.com",
      subject: "Refund for duplicate order",
      body: "I accidentally placed my Crimson Oath order twice. Order GV-9QX1Z8 is the one I want to keep — could you void the other one? Thanks!",
      createdAt: daysAgo(1),
    },
  ]);

  // Re-sync sequences after explicit id inserts
  await db.execute(
    // eslint-disable-next-line drizzle/enforce-delete-with-where
    (await import("drizzle-orm/sql")).sql`
      SELECT setval(pg_get_serial_sequence('users','id'), (SELECT MAX(id) FROM users));
    `
  );
  await db.execute(
    (await import("drizzle-orm/sql")).sql`
      SELECT setval(pg_get_serial_sequence('games','id'), (SELECT MAX(id) FROM games));
    `
  );

  console.log("Seed complete ✔  admin@gameverse.gg / admin123 · demo@gameverse.gg / demo123");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
