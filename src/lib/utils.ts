// ============================================================
// GameVerse Store — shared helpers
// ============================================================

/** Join class names, skipping falsy values. */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Format integer cents as "$1,234.56". */
export function money(cents: number) {
  return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Unit price in cents after discount — pure client-safe twin of schema.unitPrice. */
export function discountUnit(priceCents: number, discountPct: number) {
  return Math.round((priceCents * (100 - discountPct)) / 100);
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function fmtDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDateTime(d: string | Date) {
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// ---------- Payment (demo) validation ----------

/** Standard Luhn checksum. */
export function luhnValid(num: string) {
  const digits = num.replace(/\D/g, "");
  if (digits.length < 13) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** "42424242..." -> "4242 4242 ..." */
export function formatCardNumber(v: string) {
  return v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** "1226" -> "12/26" */
export function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
}

export function expiryValid(v: string) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const month = parseInt(m[1], 10);
  const year = 2000 + parseInt(m[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------- Order status meta ----------
export const ORDER_FLOW = ["processing", "shipped", "delivered"] as const;

export const STATUS_META: Record<string, { label: string; cls: string }> = {
  processing: { label: "Processing", cls: "bg-gold/15 text-gold border-gold/40" },
  shipped: { label: "Shipped", cls: "bg-neon/10 text-neon border-neon/40" },
  delivered: { label: "Delivered", cls: "bg-mint/10 text-mint border-mint/40" },
  cancelled: { label: "Cancelled", cls: "bg-flare/10 text-flare border-flare/40" },
};

/** Dispatch a window event so the navbar badge and lists refresh. */
export function emit(name: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(name));
}

export const EVT_CART = "gv:cart";
export const EVT_AUTH = "gv:auth";
export const EVT_WISH = "gv:wish";
