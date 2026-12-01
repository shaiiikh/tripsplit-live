// An icon in a soft tinted rounded square, the row marker used across the app
// (cost categories, payment methods, settings rows).
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  accent: "bg-accent-soft text-accent-text",
  transport: "bg-success-soft text-cat-transport",
  hotel: "bg-avatar2 text-cat-hotel",
  food: "bg-warning-soft text-cat-food",
  danger: "bg-danger-soft text-danger-text",
  neutral: "bg-surface2 text-muted",
  white: "bg-white",
};

export type IconTileTone = keyof typeof tones;

export function IconTile({ tone = "accent", size = "md", children, className }: { tone?: IconTileTone; size?: "md" | "lg"; children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden",
        size === "lg" ? "size-12 rounded-button [&_svg]:size-6" : "size-10 rounded-[0.625rem] [&_svg]:size-5",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
