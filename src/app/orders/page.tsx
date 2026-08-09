"use client";
// ============================================================
// GameVerse Store — Order history with expandable details
// ============================================================
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OrderT } from "@/lib/types";
import { money, fmtDateTime, cx, ORDER_FLOW } from "@/lib/utils";
import { Icon, Reveal, StatusBadge } from "@/components/ui";

function Timeline({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <p className="flex items-center gap-2 font-display text-xs tracking-widest text-flare uppercase">
        <Icon name="x" className="h-4 w-4" /> Order cancelled — payment voided
      </p>
    );
  }
  const idx = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);
  return (
    <div className="flex items-center gap-0">
      {ORDER_FLOW.map((step, i) => (
        <div key={step} className="flex items-center">
          <div className="flex flex-col items-center">
            <span
              className={cx(
                "grid h-7 w-7 place-items-center rounded-full border font-display text-[10px] font-bold",
                i <= idx ? "border-neon bg-neon/15 text-neon shadow-[0_0_12px_rgba(0,224,255,0.35)]" : "border-edge bg-panel text-dim"
              )}
            >
              {i + 1}
            </span>
            <span className={cx("mt-1.5 font-display text-[9px] tracking-[0.18em] uppercase", i <= idx ? "text-neon" : "text-dim")}>
              {step}
            </span>
          </div>
          {i < ORDER_FLOW.length - 1 && (
            <span className={cx("mx-2 mb-5 h-0.5 w-10 sm:w-20", i < idx ? "bg-neon/70" : "bg-edge")} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderT[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me").then((r) => r.json());
      if (!meRes.user) {
        router.replace("/login?next=/orders");
        return;
      }
      const res = await fetch("/api/orders").then((r) => r.json()).catch(() => ({ orders: [] }));
      setOrders(res.orders ?? []);
      if (res.orders?.length) setOpen(res.orders[0].id);
    })();
  }, [router]);

  return (
    <div className="wrap max-w-4xl py-12">
      <Reveal>
        <p className="section-eyebrow mb-2">// Mission log</p>
        <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
          Order <span className="text-volt text-glow-volt">history</span>
        </h1>
      </Reveal>

      {orders === null ? (
        <div className="mt-10 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card-glass mt-10 flex flex-col items-center px-6 py-20 text-center chamfer">
          <Icon name="box" className="h-10 w-10 text-edge" />
          <h2 className="mt-4 font-display text-xl font-bold uppercase">No missions yet</h2>
          <p className="mt-2 max-w-sm text-sm text-dim">Orders you place will appear here with live status tracking.</p>
          <Link href="/games" className="btn-neon mt-6">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          {orders.map((o, i) => {
            const expanded = open === o.id;
            return (
              <Reveal key={o.id} delay={i * 60}>
                <div className={cx("card-glass overflow-hidden transition-colors chamfer-sm", expanded && "border-neon/30")}>
                  <button
                    onClick={() => setOpen(expanded ? null : o.id)}
                    className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left"
                    aria-expanded={expanded}
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-neon">{o.orderNumber}</p>
                      <p className="text-xs text-dim">{fmtDateTime(o.createdAt)}</p>
                    </div>
                    <span className="font-display text-xs text-dim">
                      {o.items.reduce((s, it) => s + it.quantity, 0)} items
                    </span>
                    <div className="ml-auto flex items-center gap-3">
                      <span className="font-display text-lg font-bold">{money(o.totalCents)}</span>
                      <StatusBadge status={o.status} />
                      <Icon name="chevron" className={cx("h-4 w-4 text-dim transition-transform", expanded && "rotate-180")} />
                    </div>
                  </button>

                  {expanded && (
                    <div className="animate-pop-in border-t border-edge/60 bg-abyss/40 px-5 py-5">
                      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                        <Timeline status={o.status} />
                        <p className="font-display text-xs tracking-widest text-dim uppercase">
                          Card •••• {o.paymentLast4}
                        </p>
                      </div>

                      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_240px]">
                        <div className="divide-y divide-edge/40 border border-edge/50 bg-panel/40 chamfer-sm">
                          {o.items.map((it) => (
                            <div key={it.id} className="flex items-center gap-3 px-4 py-3">
                              <img src={it.coverUrl} alt="" className="h-14 w-10 shrink-0 rounded-sm object-cover" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{it.title}</p>
                                <p className="text-xs text-dim">
                                  {money(it.unitPriceCents)} × {it.quantity}
                                </p>
                              </div>
                              <span className="font-display text-sm font-semibold">{money(it.unitPriceCents * it.quantity)}</span>
                            </div>
                          ))}
                          <div className="grid grid-cols-3 gap-2 bg-panel/70 px-4 py-3 text-xs">
                            <span className="text-dim">Subtotal <b className="block text-ink">{money(o.subtotalCents)}</b></span>
                            <span className="text-dim">Tax <b className="block text-ink">{money(o.taxCents)}</b></span>
                            <span className="text-dim">Saved <b className="block text-mint">−{money(o.discountCents)}</b></span>
                          </div>
                        </div>
                        <div className="text-sm">
                          <h3 className="font-display text-[11px] font-semibold tracking-[0.2em] text-dim uppercase">Deliver to</h3>
                          <p className="mt-2 font-medium">{o.shipName}</p>
                          <p className="text-dim">{o.shipAddress}</p>
                          <p className="text-dim">{o.shipCity}, {o.shipZip}</p>
                          <p className="mt-2 text-dim">{o.shipEmail}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
