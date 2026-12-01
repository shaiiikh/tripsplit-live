// Launch animation: the two halves of the mountain slide together, the wordmark rises in,
// then the screen opens. Pure CSS (globals.css), so phones load no extra JavaScript. It
// plays on the first page of a visit only (the <head> script adds .no-splash after that)
// and is skipped when the device asks for reduced motion.
export function Splash() {
  return (
    <div className="splash" aria-hidden>
      <svg viewBox="0 0 64 64" className="splash-mark size-24">
        <rect width="64" height="64" rx="15" fill="var(--c-accent)" />
        <path className="splash-left" d="M10 46 L29 16 L29 46 Z" fill="var(--c-on-accent)" />
        <path className="splash-right" d="M34 24 L54 46 L34 46 Z" fill="var(--c-on-accent)" opacity="0.55" />
      </svg>
      <span className="splash-word text-title1 font-bold tracking-tight">
        trip<span className="font-semibold text-muted">split</span>
      </span>
    </div>
  );
}
