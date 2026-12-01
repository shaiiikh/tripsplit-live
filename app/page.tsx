// Welcome screen: the brand, one line on what the app does, and the two ways in.
import Link from "next/link";
import { AppScreen } from "@/components/ui/app-screen";
import { Brand } from "@/components/ui/brand";
import { EmojiImage } from "@/components/ui/emoji-image";

export default function Home() {
  return (
    <AppScreen className="justify-center gap-8">
      <div className="flex justify-center gap-3" aria-hidden>
        {["🏔️", "🚙", "⛺", "🍕"].map((e, i) => (
          <span key={e} className={`inline-flex size-16 items-center justify-center rounded-full bg-surface shadow-card ${i % 2 ? "translate-y-3" : ""}`}>
            <EmojiImage emoji={e} className="size-10" />
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Brand size="lg" />
        <p className="text-title3 text-muted">Plan the trip together, see everyone&apos;s share, and watch it fill up live.</p>
      </div>
      <div className="flex flex-col gap-3">
        <Link href="/j" className="inline-flex min-h-button items-center justify-center rounded-full bg-accent px-6 text-headline text-on-accent transition-transform duration-press active:scale-[0.97]">
          Join a trip
        </Link>
        <Link href="/host" className="inline-flex min-h-button items-center justify-center rounded-full bg-accent-soft px-6 text-headline text-accent-text transition-transform duration-press active:scale-[0.97]">
          I&apos;m the host
        </Link>
      </div>
    </AppScreen>
  );
}
