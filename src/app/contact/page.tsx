"use client";
// ============================================================
// GameVerse Store — Contact us (form + HQ info + FAQ)
// ============================================================
import { useState } from "react";
import { Icon, Reveal, Spinner, FieldError } from "@/components/ui";
import { useToast } from "@/components/ToastContext";
import { cx, EMAIL_RE } from "@/lib/utils";

const FAQS = [
  {
    q: "How fast do game keys arrive?",
    a: "Instantly. The moment your payment clears, your key is generated and delivered to your inbox and order history — median delivery time is under 8 seconds.",
  },
  {
    q: "What is your refund policy?",
    a: "Unredeemed keys can be refunded within 14 days of purchase, no questions asked. Redeemed keys can only be refunded if the key itself is faulty.",
  },
  {
    q: "Do Neon Week discounts stack with member pricing?",
    a: "Member pricing applies on top of catalogue discounts automatically at checkout — the savings line in your cart shows the combined total.",
  },
  {
    q: "Can I gift a game to another player?",
    a: "Yes — during checkout, use the delivery email field with your friend's address. The key and a GameVerse gift card will land in their inbox.",
  },
];

export default function ContactPage() {
  const { push } = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", body: "" });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Please tell us your name";
    if (!EMAIL_RE.test(form.email)) er.email = "Enter a valid email";
    if (form.subject.trim().length < 3) er.subject = "Subject is too short";
    if (form.body.trim().length < 10) er.body = "Message must be at least 10 characters";
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).finally(() => setBusy(false));
    if (res.ok) {
      setSent(true);
      push("success", "Message received — our crew replies within 24h");
    } else {
      const d = await res.json().catch(() => ({}));
      push("error", d.error ?? "Could not send message");
    }
  }

  return (
    <div className="wrap py-12">
      <Reveal>
        <p className="section-eyebrow mb-2">// Open channel</p>
        <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">
          Contact <span className="text-neon text-glow">us</span>
        </h1>
        <p className="mt-3 max-w-xl text-dim">
          Order issues, key problems, partnership pitches — the support crew monitors this channel around the clock.
        </p>
      </Reveal>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        {/* Form */}
        <Reveal className="card-glass p-6 chamfer sm:p-8">
          {sent ? (
            <div className="animate-pop-in py-10 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-mint/60 bg-mint/10">
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-mint" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path className="check-draw" d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold uppercase">Transmission received</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-dim">
                Thanks, {form.name.split(" ")[0] || "player"} — a support agent will reply to <b className="text-ink">{form.email}</b> within 24 hours.
              </p>
              <button
                onClick={() => { setSent(false); setForm({ name: "", email: "", subject: "", body: "" }); }}
                className="btn-ghost mt-7"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="label">Your name</label>
                  <input id="c-name" className={cx("input", errors.name && "input-error")} value={form.name} onChange={set("name")} placeholder="Jesse Vex" />
                  <FieldError msg={errors.name} />
                </div>
                <div>
                  <label htmlFor="c-email" className="label">Email</label>
                  <input id="c-email" type="email" className={cx("input", errors.email && "input-error")} value={form.email} onChange={set("email")} placeholder="you@station.gg" />
                  <FieldError msg={errors.email} />
                </div>
              </div>
              <div>
                <label htmlFor="c-subject" className="label">Subject</label>
                <input id="c-subject" className={cx("input", errors.subject && "input-error")} value={form.subject} onChange={set("subject")} placeholder="Order GV-XXXXXX question" />
                <FieldError msg={errors.subject} />
              </div>
              <div>
                <label htmlFor="c-body" className="label">Message</label>
                <textarea id="c-body" rows={6} className={cx("input resize-y", errors.body && "input-error")} value={form.body} onChange={set("body")} placeholder="Tell us what's up…" />
                <FieldError msg={errors.body} />
              </div>
              <button type="submit" disabled={busy} className="btn-neon px-8!">
                {busy ? <Spinner /> : <Icon name="mail" className="h-4 w-4" />}
                {busy ? "Transmitting…" : "Send message"}
              </button>
            </form>
          )}
        </Reveal>

        {/* Info + FAQ */}
        <div className="space-y-6">
          <Reveal delay={80} className="card-glass p-6 chamfer-sm">
            <h2 className="font-display text-base font-bold tracking-wide uppercase">Support HQ</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Icon name="pin" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-neon" />
                <span className="text-dim">88 Circuit Avenue<br />Neo Harbor, CA 90210</span>
              </li>
              <li className="flex items-center gap-3">
                <Icon name="mail" className="h-4.5 w-4.5 shrink-0 text-neon" />
                <a href="mailto:support@gameverse.gg" className="text-dim transition-colors hover:text-neon">support@gameverse.gg</a>
              </li>
              <li className="flex items-center gap-3">
                <Icon name="phone" className="h-4.5 w-4.5 shrink-0 text-neon" />
                <span className="text-dim">+1 (555) 010-VERSE</span>
              </li>
              <li className="flex items-center gap-3">
                <Icon name="bolt" className="h-4.5 w-4.5 shrink-0 text-mint" />
                <span className="text-dim">Live chat · 24/7/365</span>
              </li>
            </ul>
          </Reveal>

          <Reveal delay={140}>
            <h2 className="mb-3 font-display text-base font-bold tracking-wide uppercase">Quick answers</h2>
            <div className="space-y-2">
              {FAQS.map((faq, i) => (
                <div key={i} className={cx("card-glass overflow-hidden transition-colors chamfer-sm", openFaq === i && "border-neon/30")}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                    aria-expanded={openFaq === i}
                  >
                    <span className="text-sm font-medium">{faq.q}</span>
                    <Icon name="chevron" className={cx("h-4 w-4 shrink-0 text-neon transition-transform duration-300", openFaq === i && "rotate-180")} />
                  </button>
                  <div className={cx("grid transition-all duration-300", openFaq === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <div className="overflow-hidden">
                      <p className="px-4 pb-4 text-sm leading-relaxed text-dim">{faq.a}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
