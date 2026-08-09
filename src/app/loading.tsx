// ============================================================
// GameVerse Store — global route loading animation
// ============================================================
export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-6">
      <div className="relative">
        <div className="animate-pulse-glow absolute -inset-6 rounded-full bg-neon/15 blur-2xl" aria-hidden />
        <div className="card-glass relative grid h-20 w-20 place-items-center chamfer">
          <svg viewBox="0 0 24 24" className="animate-spin-slow h-9 w-9 text-neon" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 12h4m-2-2v4M15 11h.01M18 13h.01" strokeLinecap="round" />
            <path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 3.8L1 14.6A2.6 2.6 0 0 0 5.3 17l1.8-1.9h9.8l1.8 1.9a2.6 2.6 0 0 0 4.3-2.4l-1.1-5.8A4.7 4.7 0 0 0 17.3 5Z" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      <div className="text-center">
        <p className="font-display text-sm font-bold tracking-[0.35em] text-ink uppercase">
          Loading the Verse<span className="animate-blink text-neon">_</span>
        </p>
        <div className="mx-auto mt-3 h-1 w-44 overflow-hidden bg-panel chamfer-sm">
          <div className="skeleton h-full w-full" />
        </div>
      </div>
    </div>
  );
}
