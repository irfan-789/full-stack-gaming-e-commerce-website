"use client";
// ============================================================
// GameVerse Store — Registration with live password strength
// ============================================================
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import { Icon, Spinner, FieldError } from "@/components/ui";
import { useToast } from "@/components/ToastContext";
import { cx, emit, EMAIL_RE, EVT_AUTH, EVT_CART } from "@/lib/utils";

function strength(pw: string): { score: number; label: string; color: string } {
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++;
  if (s <= 1) return { score: s, label: "Weak signal", color: "var(--color-flare)" };
  if (s === 2) return { score: s, label: "Getting there", color: "var(--color-gold)" };
  if (s === 3) return { score: s, label: "Strong", color: "var(--color-neon)" };
  return { score: s, label: "Fortress grade", color: "var(--color-mint)" };
}

export default function RegisterPage() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/dashboard";
  const { push } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const pw = strength(password);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (name.trim().length < 2) er.name = "Name must be at least 2 characters";
    if (!EMAIL_RE.test(email)) er.email = "Enter a valid email";
    if (password.length < 6) er.password = "Minimum 6 characters";
    if (confirm !== password) er.confirm = "Passwords do not match";
    setErrors(er);
    if (Object.keys(er).length) {
      setShake(true);
      setTimeout(() => setShake(false), 550);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      push("success", `Account created — welcome to the Verse, ${data.user.name.split(" ")[0]}!`);
      emit(EVT_AUTH);
      emit(EVT_CART);
      router.push(next);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Registration failed" });
      setShake(true);
      setTimeout(() => setShake(false), 550);
      setBusy(false);
    }
  }

  const input = (key: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={key} className="label">{props["aria-label"] ?? key}</label>
      <input
        id={key}
        value={(props as { value?: string }).value}
        onChange={(e) => {
          const setter = { name: setName, email: setEmail, password: setPassword, confirm: setConfirm }[key];
          setter?.(e.target.value);
          setErrors((x) => ({ ...x, [key]: undefined, form: undefined }));
        }}
        className={cx("input", errors[key] && "input-error")}
        {...props}
      />
      <FieldError msg={errors[key]} />
    </div>
  );

  return (
    <AuthLayout
      accent="var(--color-volt)"
      title={<>Create your <span className="text-volt text-glow-volt">player ID</span></>}
      subtitle="One account for deals, wishlists, order tracking and Neon Week member pricing."
      footer={
        <>
          Already enlisted?{" "}
          <Link href={`/login${next !== "/dashboard" ? `?next=${next}` : ""}`} className="font-semibold text-neon hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <h2 className="font-display text-2xl font-bold tracking-tight uppercase">Register</h2>
      <p className="mt-1 text-sm text-dim">Free forever. No credit card required.</p>

      {errors.form && (
        <div className="mt-4 flex items-center gap-2.5 border border-flare/50 bg-flare/10 px-4 py-3 text-sm text-flare chamfer-sm">
          <Icon name="x" className="h-4 w-4 shrink-0" />
          {errors.form}
        </div>
      )}

      <form onSubmit={submit} className={cx("mt-6 space-y-4", shake && "animate-shake")} noValidate>
        {input("name", { "aria-label": "Gamer name", placeholder: "Jesse Vex", value: name, autoComplete: "name" })}
        {input("email", { "aria-label": "Email", type: "email", placeholder: "you@station.gg", value: email, autoComplete: "email" })}
        <div>
          {input("password", { "aria-label": "Password", type: "password", placeholder: "Min. 6 characters", value: password, autoComplete: "new-password" })}
          {password && (
            <div className="mt-2">
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 flex-1 rounded-full transition-all duration-300"
                    style={{ background: i < pw.score ? pw.color : "var(--color-edge)" }}
                  />
                ))}
              </div>
              <p className="mt-1.5 font-display text-[10px] tracking-[0.18em] uppercase" style={{ color: pw.color }}>
                {pw.label}
              </p>
            </div>
          )}
        </div>
        {input("confirm", { "aria-label": "Confirm password", type: "password", placeholder: "Repeat password", value: confirm, autoComplete: "new-password" })}
        <button type="submit" disabled={busy} className="btn-volt w-full py-3.5!">
          {busy ? <Spinner /> : <Icon name="user" className="h-4 w-4" />}
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
