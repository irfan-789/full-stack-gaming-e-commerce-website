"use client";
// ============================================================
// GameVerse Store — footer: newsletter, link columns, socials
// ============================================================
import { useState } from "react";
import Link from "next/link";
import { EMAIL_RE } from "@/lib/utils";
import { Icon, Spinner, FieldError } from "./ui";
import { useToast } from "./ToastContext";

const SHOP = [
  { href: "/games", label: "All games" },
  { href: "/games?sale=1", label: "Neon Week deals" },
  { href: "/games?sort=new", label: "New arrivals" },
  { href: "/games?sort=rating", label: "Top rated" },
];
const SUPPORT = [
  { href: "/contact", label: "Contact us" },
  { href: "/orders", label: "Track an order" },
  { href: "/dashboard", label: "Your account" },
  { href: "/contact", label: "Refund policy" },
];
const SOCIALS = ["discord", "twitch", "youtube", "xsocial"] as const;

export default function Footer() {
  const { push } = useToast();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setErr("Enter a valid email address");
      return;
    }
    setErr("");
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    setBusy(false);
    setEmail("");
    push("success", "Welcome to the Verse — patch notes incoming.");
  }

  return (
    <footer className="mt-24 border-t border-edge/60 bg-abyss/60">
      {/* Newsletter band */}
      <div className="wrap -mb-px pt-14">
        <div className="card-glass relative overflow-hidden px-6 py-8 chamfer sm:px-10">
          <div
            className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full opacity-25 blur-3xl"
            style={{ background: "var(--color-volt)" }}
            aria-hidden
          />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="section-eyebrow mb-2">// Transmission</p>
              <h3 className="font-display text-2xl font-bold tracking-wide sm:text-3xl">
                JOIN THE <span className="text-neon text-glow">VERSE</span>
              </h3>
              <p className="mt-2 max-w-md text-sm text-dim">
                Weekly drops, exclusive keys and member-only discounts. No spam — only signal.
              </p>
            </div>
            <form onSubmit={subscribe} className="w-full max-w-md">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@station.gg"
                  aria-label="Email for newsletter"
                  className={`input flex-1 ${err ? "input-error" : ""}`}
                />
                <button type="submit" disabled={busy} className="btn-neon shrink-0">
                  {busy ? <Spinner /> : <Icon name="bolt" className="h-4 w-4" />}
                  Subscribe
                </button>
              </div>
              <FieldError msg={err} />
            </form>
          </div>
        </div>
      </div>

      {/* Link columns */}
      <div className="wrap grid grid-cols-2 gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center chamfer-sm border border-neon/40 bg-neon/10">
              <Icon name="gamepad" className="h-5 w-5 text-neon" />
            </span>
            <span className="font-display text-lg font-bold tracking-[0.14em]">
              GAME<span className="text-neon">VERSE</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-dim">
            The premium storefront for players who want their keys instant, their deals loud and their
            backlog legendary.
          </p>
          <div className="mt-5 flex gap-2">
            {SOCIALS.map((s) => (
              <a
                key={s}
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label={s}
                className="grid h-9 w-9 place-items-center border border-edge bg-panel/60 text-dim transition-all duration-200 hover:-translate-y-0.5 hover:border-neon/50 hover:text-neon hover:shadow-[0_0_16px_rgba(0,224,255,0.25)]"
              >
                <Icon name={s} className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        {[
          { title: "Shop", links: SHOP },
          { title: "Support", links: SUPPORT },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-display text-xs font-semibold tracking-[0.22em] text-ink uppercase">{col.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-dim transition-colors hover:text-neon">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="font-display text-xs font-semibold tracking-[0.22em] text-ink uppercase">HQ</h4>
          <ul className="mt-4 space-y-3 text-sm text-dim">
            <li className="flex items-start gap-2.5">
              <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
              88 Circuit Avenue, Neo Harbor, CA 90210
            </li>
            <li className="flex items-center gap-2.5">
              <Icon name="mail" className="h-4 w-4 shrink-0 text-neon" />
              support@gameverse.gg
            </li>
            <li className="flex items-center gap-2.5">
              <Icon name="phone" className="h-4 w-4 shrink-0 text-neon" />
              +1 (555) 010-VERSE
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-edge/60">
        <div className="wrap flex flex-col items-center justify-between gap-3 py-5 sm:flex-row">
          <p className="text-xs text-dim">© 2026 GameVerse Entertainment. All realms reserved.</p>
          <div className="flex items-center gap-2">
            <span className="text-[10px] tracking-widest text-dim/70 uppercase">Demo build · payments simulated</span>
            {["VISA", "MC", "G-PAY"].map((p) => (
              <span key={p} className="border border-edge bg-panel/60 px-2 py-0.5 font-display text-[10px] font-semibold text-dim">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
