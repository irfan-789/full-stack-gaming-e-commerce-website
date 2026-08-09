// ============================================================
// GameVerse Store — shared JSON shapes (client-safe, no DB imports)
// ============================================================

export type GameT = {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  priceCents: number;
  discountPct: number;
  rating: number;
  ratingCount: number;
  coverUrl: string;
  accent: string;
  featured: boolean;
  bestSeller: boolean;
  isNew: boolean;
  releaseYear: number;
  developer: string;
  publisher: string;
  platforms: string[];
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
};

export type MeT = {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  hue: number;
  createdAt: string;
};

export type CartItemT = {
  id: number;
  quantity: number;
  game: GameT;
};

export type OrderItemT = {
  id: number;
  title: string;
  coverUrl: string;
  unitPriceCents: number;
  quantity: number;
  gameId: number | null;
};

export type OrderT = {
  id: number;
  orderNumber: string;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  status: string;
  paymentLast4: string;
  shipName: string;
  shipEmail: string;
  shipAddress: string;
  shipCity: string;
  shipZip: string;
  createdAt: string;
  items: OrderItemT[];
};
