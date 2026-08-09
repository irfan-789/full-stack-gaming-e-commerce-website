"use client";
// ============================================================
// GameVerse Store — Login
// ============================================================
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import { Icon, Spinner, FieldError } from "@/components/ui";
import { useToast } from "@/components/ToastContext";
import { cx, emit, EMAIL_RE, EVT_AUTH, EVT_CART } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/dashboard";
  const { push } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: typeof errors = {};
    if (!EMAIL_RE.test(email)) er.email = "Enter a valid email";
    if (!password) er.password = "Password is required";
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Login failed");
      push("success", `Welcome back, ${data.user.name.split(" ")[0]}!`);
      emit(EVT_AUTH);
      emit(EVT_CART);
      router.push(next);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Login failed" });
      setShake(true);
      setTimeout(() => setShake(false), 550);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      accent="var(--color-neon)"
      title={<>Re-enter the <span className="text-neon text-glow">Verse</span></>}
      subtitle="Sign in to sync your cart, wishlist and order history across the grid."
      footer={
        <>
          New player?{" "}
          <Link href={`/register${next !== "/dashboard" ? `?next=${next}` : ""}`} className="font-semibold text-neon hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <h2 className="font-display text-2xl font-bold tracking-tight uppercase">Sign in</h2>
      <p className="mt-1 text-sm text-dim">Access your player dashboard</p>

      {errors.form && (
        <div className="mt-4 flex items-center gap-2.5 border border-flare/50 bg-flare/10 px-4 py-3 text-sm text-flare chamfer-sm">
          <Icon name="x" className="h-4 w-4 shrink-0" />
          {errors.form}
        </div>
      )}

      <form onSubmit={submit} className={cx("mt-6 space-y-4", shake && "animate-shake")} noValidate>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: undefined, form: undefined })); }}
            placeholder="you@station.gg"
            className={cx("input", errors.email && "input-error")}
            autoComplete="email"
          />
          <FieldError msg={errors.email} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: undefined, form: undefined })); }}
              placeholder="••••••••"
              className={cx("input pr-11!", errors.password && "input-error")}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3.5 -translate-y-1/2 cursor-pointer text-dim transition-colors hover:text-neon"
            >
              <Icon name="eye" className="h-4.5 w-4.5" />
            </button>
          </div>
          <FieldError msg={errors.password} />
        </div>
        <button type="submit" disabled={busy} className="btn-neon w-full py-3.5!">
          {busy ? <Spinner /> : <Icon name="bolt" className="h-4 w-4" />}
          {busy ? "Authenticating…" : "Sign in"}
        </button>
      </form>

      <div className="mt-6 border border-edge/70 bg-abyss/70 p-4 chamfer-sm">
        <p className="font-display text-[10px] font-semibold tracking-[0.22em] text-gold uppercase">Demo access</p>
        <div className="mt-2 space-y-1.5 font-display text-xs text-dim">
          <p>
            Player — <button className="cursor-pointer text-neon hover:underline" onClick={() => { setEmail("demo@gameverse.gg"); setPassword("demo123"); }}>demo@gameverse.gg / demo123</button>
          </p>
          <p>
            Admin — <button className="cursor-pointer text-volt hover:underline" onClick={() => { setEmail("admin@gameverse.gg"); setPassword("admin123"); }}>admin@gameverse.gg / admin123</button>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
