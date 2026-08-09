"use client";
// ============================================================
// GameVerse Store — Checkout: validated form → simulated payment
// → order confirmation with animated success state
// ============================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CartItemT, MeT, OrderT } from "@/lib/types";
import {
  money,
  discountUnit,
  EMAIL_RE,
  luhnValid,
  formatCardNumber,
  formatExpiry,
  expiryValid,
  cx,
  emit,
  EVT_CART,
} from "@/lib/utils";
import { Icon, Reveal, Spinner, FieldError } from "@/components/ui";
import { useToast } from "@/components/ToastContext";

type Form = {
  shipName: string;
  shipEmail: string;
  shipAddress: string;
  shipCity: string;
  shipZip: string;
  cardName: string;
  cardNumber: string;
  expiry: string;
  cvc: string;
};

const EMPTY: Form = {
  shipName: "",
  shipEmail: "",
  shipAddress: "",
  shipCity: "",
  shipZip: "",
  cardName: "",
  cardNumber: "",
  expiry: "",
  cvc: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { push } = useToast();
  const [me, setMe] = useState<MeT | null | undefined>(undefined);
  const [items, setItems] = useState<CartItemT[] | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState<OrderT | null>(null);
  const [shake, setShake] = useState(false);

  // Auth + cart guard
  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (!data.user) {
        router.replace("/login?next=/checkout");
        return;
      }
      setMe(data.user);
      const cartRes = await fetch("/api/cart");
      const cart = await cartRes.json();
      setItems(cart.items);
      if (!cart.items.length) router.replace("/cart");
    })();
  }, [router]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    if (k === "cardNumber") v = formatCardNumber(v);
    if (k === "expiry") v = formatExpiry(v);
    if (k === "cvc") v = v.replace(/\D/g, "").slice(0, 4);
    if (k === "shipZip") v = v.slice(0, 10);
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  function validate(): boolean {
    const er: Partial<Record<keyof Form, string>> = {};
    if (form.shipName.trim().length < 2) er.shipName = "Full name is required";
    if (!EMAIL_RE.test(form.shipEmail)) er.shipEmail = "Valid email required";
    if (form.shipAddress.trim().length < 5) er.shipAddress = "Street address is required";
    if (form.shipCity.trim().length < 2) er.shipCity = "City is required";
    if (!/^[0-9A-Za-z -]{3,10}$/.test(form.shipZip.trim())) er.shipZip = "Invalid ZIP / postcode";
    if (form.cardName.trim().length < 2) er.cardName = "Name on card required";
    if (form.cardNumber.replace(/\s/g, "").length !== 16 || !luhnValid(form.cardNumber))
      er.cardNumber = "Enter a valid card number";
    if (!expiryValid(form.expiry)) er.expiry = "Invalid or past expiry";
    if (!/^\d{3,4}$/.test(form.cvc)) er.cvc = "3–4 digits";
    setErrors(er);
    if (Object.keys(er).length) {
      setShake(true);
      setTimeout(() => setShake(false), 550);
      return false;
    }
    return true;
  }

  // Prefill delivery fields from the signed-in profile
  useEffect(() => {
    if (me) {
      setForm((f) => ({
        ...f,
        shipName: f.shipName || me.name,
        shipEmail: f.shipEmail || me.email,
      }));
    }
  }, [me]);

  const load = useCallback(async () => {
    const res = await fetch("/api/cart");
    const data = await res.json();
    setItems(data.items);
  }, []);
  useEffect(() => {
    if (me) load();
  }, [me, load]);

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) {
      push("error", "Please fix the highlighted fields");
      return;
    }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1500)); // simulated gateway
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipName: form.shipName.trim(),
          shipEmail: form.shipEmail.trim(),
          shipAddress: form.shipAddress.trim(),
          shipCity: form.shipCity.trim(),
          shipZip: form.shipZip.trim(),
          paymentLast4: form.cardNumber.replace(/\D/g, "").slice(-4),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Order failed");
      emit(EVT_CART);
      const detail = await fetch(`/api/orders/${data.id}`);
      const d = await detail.json();
      setPlaced(d.order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      push("error", err instanceof Error ? err.message : "Checkout failed");
      setProcessing(false);
    }
  }

  const subtotal = items?.reduce((s, i) => s + discountUnit(i.game.priceCents, i.game.discountPct) * i.quantity, 0) ?? 0;
  const savings = items?.reduce((s, i) => s + (i.game.priceCents - discountUnit(i.game.priceCents, i.game.discountPct)) * i.quantity, 0) ?? 0;
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + tax;

  if (me === undefined || (items === null && !placed)) {
    return (
      <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <div className="skeleton h-9 w-64" />
          <div className="skeleton h-64" />
          <div className="skeleton h-48" />
        </div>
        <div className="skeleton h-80" />
      </div>
    );
  }

  /* ---------------- Success state ---------------- */
  if (placed) {
    return (
      <div className="wrap max-w-2xl py-16">
        <div className="card-glass animate-pop-in relative overflow-hidden p-8 text-center chamfer sm:p-12">
          <div className="hero-floor opacity-50" aria-hidden />
          <div className="relative">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-mint/60 bg-mint/10 shadow-[0_0_36px_rgba(61,240,140,0.35)]">
              <svg viewBox="0 0 24 24" className="h-10 w-10 text-mint" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path className="check-draw" d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="section-eyebrow mt-6! text-mint!">// Transmission confirmed</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase sm:text-4xl">
              Order <span className="text-mint">{placed.orderNumber}</span> locked in
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-dim">
              Confirmation sent to <b className="text-ink">{placed.shipEmail}</b>. Your keys are being forged — track
              the drop anytime from your dashboard.
            </p>

            <div className="mx-auto mt-8 max-w-md border border-edge/70 bg-abyss/70 text-left chamfer-sm">
              {placed.items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 border-b border-edge/50 px-4 py-3 last:border-0">
                  <img src={it.coverUrl} alt="" className="h-12 w-9 rounded-sm object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold">{it.title}</p>
                    <p className="text-xs text-dim">Qty {it.quantity}</p>
                  </div>
                  <span className="font-display text-sm font-bold text-neon">{money(it.unitPriceCents * it.quantity)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between bg-panel/60 px-4 py-3">
                <span className="font-display text-xs font-bold tracking-[0.2em] uppercase">Total paid</span>
                <span className="font-display text-xl font-bold text-mint">{money(placed.totalCents)}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/orders" className="btn-neon">
                <Icon name="box" className="h-4 w-4" />
                Order history
              </Link>
              <Link href="/games" className="btn-ghost">
                Keep browsing
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- Form state ---------------- */
  const field = (k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={k} className="label">
        {props["aria-label"] ?? k}
      </label>
      <input
        id={k}
        value={form[k]}
        onChange={set(k)}
        className={cx("input", errors[k] && "input-error")}
        {...props}
      />
      <FieldError msg={errors[k]} />
    </div>
  );

  return (
    <div className="wrap py-12">
      <Reveal>
        <p className="section-eyebrow mb-2">// Final checkpoint</p>
        <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
          Secure <span className="text-neon text-glow">checkout</span>
        </h1>
        <p className="mt-2 text-sm text-dim">
          Signed in as <b className="text-ink">{me?.email}</b> — demo gateway, no real charge. Try{" "}
          <code className="rounded bg-panel px-1.5 py-0.5 font-display text-xs text-mint">4242 4242 4242 4242</code>
        </p>
      </Reveal>

      <form onSubmit={placeOrder} className={cx("mt-10 grid items-start gap-8 lg:grid-cols-[1fr_380px]", shake && "animate-shake")} noValidate>
        <div className="space-y-8">
          {/* Delivery */}
          <Reveal className="card-glass p-6 chamfer">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold tracking-wide uppercase">
              <span className="grid h-7 w-7 place-items-center bg-neon/10 font-display text-sm text-neon">1</span>
              Delivery details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("shipName", { "aria-label": "Full name", placeholder: "Jesse Vex", autoComplete: "name" })}
              {field("shipEmail", { "aria-label": "Email", type: "email", placeholder: "you@station.gg", autoComplete: "email" })}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px_120px]">
              {field("shipAddress", { "aria-label": "Street address", placeholder: "88 Circuit Avenue" })}
              {field("shipCity", { "aria-label": "City", placeholder: "Neo Harbor" })}
              {field("shipZip", { "aria-label": "ZIP code", placeholder: "90210" })}
            </div>
          </Reveal>

          {/* Payment */}
          <Reveal delay={80} className="card-glass p-6 chamfer">
            <h2 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold tracking-wide uppercase">
              <span className="grid h-7 w-7 place-items-center bg-volt/15 font-display text-sm text-volt">2</span>
              Payment
              <span className="ml-auto flex items-center gap-1.5 font-body text-[11px] font-normal normal-case text-dim">
                <Icon name="shield" className="h-3.5 w-3.5 text-mint" /> encrypted
              </span>
            </h2>
            <div className="grid gap-4">
              {field("cardName", { "aria-label": "Name on card", placeholder: "JESSE VEX" })}
              <div className="relative">
                {field("cardNumber", { "aria-label": "Card number", inputMode: "numeric", placeholder: "4242 4242 4242 4242" })}
                <Icon name="shield" className="absolute top-9 right-3.5 h-4 w-4 text-dim" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {field("expiry", { "aria-label": "Expiry (MM/YY)", placeholder: "12/28", inputMode: "numeric" })}
                {field("cvc", { "aria-label": "CVC", inputMode: "numeric", placeholder: "123" })}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Summary */}
        <div className="card-glass sticky top-28 p-6 chamfer">
          <h2 className="font-display text-lg font-bold tracking-wide uppercase">Your drop</h2>
          <div className="mt-4 max-h-64 space-y-3 overflow-auto pr-1">
            {items?.map((i) => (
              <div key={i.id} className="flex items-center gap-3">
                <img src={i.game.coverUrl} alt="" className="h-14 w-10 shrink-0 rounded-sm object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{i.game.title}</p>
                  <p className="text-xs text-dim">Qty {i.quantity}</p>
                </div>
                <span className="font-display text-sm font-semibold">{money(discountUnit(i.game.priceCents, i.game.discountPct) * i.quantity)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-5 space-y-2.5 border-t border-edge/70 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-dim">Subtotal</dt>
              <dd className="font-display font-semibold">{money(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-dim">Savings</dt>
              <dd className="font-display font-semibold text-mint">−{money(savings)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-dim">Tax (8%)</dt>
              <dd className="font-display font-semibold">{money(tax)}</dd>
            </div>
            <div className="flex justify-between border-t border-edge/70 pt-3">
              <dt className="font-display font-bold uppercase">Total</dt>
              <dd className="font-display text-2xl font-bold text-neon">{money(total)}</dd>
            </div>
          </dl>
          <button type="submit" disabled={processing} className="btn-neon mt-6 w-full py-4!">
            {processing ? (
              <>
                <Spinner />
                Processing payment…
              </>
            ) : (
              <>
                <Icon name="bolt" className="h-4 w-4" />
                Pay {money(total)}
              </>
            )}
          </button>
          <p className="mt-4 text-center text-[11px] leading-relaxed text-dim">
            By completing this purchase you agree to the Verse terms. Keys deliver instantly after confirmation.
          </p>
        </div>
      </form>
    </div>
  );
}
