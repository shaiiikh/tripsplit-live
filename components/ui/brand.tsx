// The TripSplit brand: a green rounded-square app icon with a mountain, and the wordmark.
import { MountainSnow } from "lucide-react";

export function Brand({ size = "md" }: { size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className={lg ? "inline-flex size-16 items-center justify-center rounded-[1.125rem] bg-accent text-on-accent shadow-card" : "inline-flex size-10 items-center justify-center rounded-button bg-accent text-on-accent shadow-card"}>
        <MountainSnow className={lg ? "size-9" : "size-6"} strokeWidth={2.2} />
      </span>
      <span className={lg ? "text-title1 font-bold tracking-tight" : "text-title3 font-bold tracking-tight"}>
        TripSplit<span className="text-accent-text">.</span>
      </span>
    </div>
  );
}
