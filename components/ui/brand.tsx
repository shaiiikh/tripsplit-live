// The TripSplit brand. The mark is a mountain split down the middle (a trip, shared):
// white on a charcoal app-icon square, the right half a step lower and lighter. The
// wordmark is "tripsplit" in lowercase, "split" in the muted tone. The same mark is the
// browser and home-screen icon (app/icon.svg).

export function BrandMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <rect width="64" height="64" rx="15" fill="var(--c-accent)" />
      <path d="M10 46 L29 16 L29 46 Z" fill="var(--c-on-accent)" />
      <path d="M34 24 L54 46 L34 46 Z" fill="var(--c-on-accent)" opacity="0.55" />
    </svg>
  );
}

const sizes = {
  sm: { mark: "size-7", word: "text-headline" },
  md: { mark: "size-10", word: "text-title3" },
  lg: { mark: "size-16", word: "text-title1" },
};

export function Brand({ size = "md" }: { size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <div className="flex items-center gap-2">
      <BrandMark className={`${s.mark} shrink-0`} />
      <span className={`${s.word} font-bold tracking-tight`}>
        trip<span className="font-semibold text-muted">split</span>
      </span>
    </div>
  );
}
