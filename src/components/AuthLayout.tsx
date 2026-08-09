"use client";
// ============================================================
// GameVerse Store — auth pages shared shell (promo + form card)
// ============================================================
import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, Reveal } from "./ui";

const PERKS = [
  ["bolt", "Instant key delivery on every order"],
  ["heart", "Wishlist syncs across all your devices"],
  ["shield", "Neon Week member pricing, year-round"],
  ["box", "Full order history & tracking dashboard"],
] as const;

export default function AuthLayout({
  title,
  accent,
  subtitle,
  children,
  footer,
}: {
  title: ReactNode;
  accent: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="wrap grid items-stretch gap-8 py-14 lg:grid-cols-[1fr_460px]">
      {/* Promo panel */}
      <Reveal className="card-glass scanlines relative hidden overflow-hidden p-10 chamfer lg:block">
        <div className="hero-floor" aria-hidden />
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-20 blur-3xl" style={{ background: accent }} aria-hidden />
        <div className="relative flex h-full flex-col">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center chamfer-sm border border-neon/40 bg-neon/10">
              <Icon name="gamepad" className="h-5 w-5 text-neon" />
            </span>
            <span className="font-display text-lg font-bold tracking-[0.14em]">
              GAME<span className="text-neon">VERSE</span>
            </span>
          </Link>
          <h1 className="mt-12 font-display text-4xl leading-tight font-bold tracking-tight uppercase xl:text-5xl">{title}</h1>
          <p className="mt-4 max-w-sm text-dim">{subtitle}</p>
          <ul className="mt-10 space-y-4">
            {PERKS.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-sm text-ink/85">
                <span className="grid h-8 w-8 shrink-0 place-items-center border border-edge bg-panel/70 chamfer-sm" style={{ color: accent }}>
                  <Icon name={icon} className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-12">
            <p className="font-display text-xs tracking-[0.3em] text-dim uppercase">
              Trusted by <span className="text-neon">2.4M</span> players across the grid
            </p>
          </div>
        </div>
      </Reveal>

      {/* Form card */}
      <Reveal delay={100} className="flex">
        <div className="card-glass w-full self-center p-7 chamfer sm:p-9">
          {children}
          <div className="mt-7 border-t border-edge/60 pt-5 text-center text-sm text-dim">{footer}</div>
        </div>
      </Reveal>
    </div>
  );
}
