// The phone's trip header: the destination over a mountain silhouette drawn in the tint
// with a soft gradient (an inline SVG, no stock photo), with trip length and friend count.
export function TripHero({ destination, days, months, count }: { destination: string; days: number; months: number; count: number }) {
  return (
    <header className="relative overflow-hidden rounded-card bg-surface">
      <svg aria-hidden viewBox="0 0 400 160" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--c-accent)" stopOpacity="0.18" />
            <stop offset="1" stopColor="var(--c-accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <rect width="400" height="160" fill="url(#sky)" />
        <path d="M0 160 L70 70 L110 105 L170 40 L230 110 L270 80 L330 125 L400 75 L400 160 Z" fill="var(--c-accent)" opacity="0.22" />
        <path d="M0 160 L50 120 L120 135 L190 95 L260 140 L330 110 L400 135 L400 160 Z" fill="var(--c-accent)" opacity="0.35" />
        <path d="M170 40 L182 54 L170 50 L158 54 Z" fill="var(--c-surface)" opacity="0.9" />
      </svg>
      <div className="relative flex min-h-[9rem] flex-col justify-end gap-1 p-5">
        <h1 className="text-large-title">{destination}</h1>
        <p className="text-subhead text-muted">
          {days} days · {months === 0 ? "this month" : `in ${months} months`} · {count} {count === 1 ? "friend" : "friends"}
        </p>
      </div>
    </header>
  );
}
