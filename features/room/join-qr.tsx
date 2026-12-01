"use client";
// How to join: a QR code pointing to /j/<code> on this site, and the 4-digit code in big
// type for people who prefer to type it. "hero" is the large "Scan to join" panel shown
// while nobody has joined yet; "corner" is the compact panel beside the friends grid.
// The QR keeps the standard 4-module white border (quiet zone) so phones at the back can
// scan it, and it is drawn as SVG path data, so no HTML is ever injected.
import QRCode from "qrcode";
import { useMemo, useSyncExternalStore } from "react";

const QUIET_ZONE = 4;
const subscribeNever = () => () => {};

export function JoinQr({ code, variant = "corner" }: { code: string; variant?: "corner" | "hero" }) {
  const hero = variant === "hero";
  const origin = useSyncExternalStore(subscribeNever, () => window.location.origin, () => "");
  const url = origin ? `${origin}/j/${code}` : "";

  const qr = useMemo(() => {
    if (!url) return null;
    const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
    let d = "";
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.get(row, col)) d += `M${col} ${row}h1v1h-1z`;
      }
    }
    return { d, size: modules.size };
  }, [url]);

  const box = qr ? qr.size + QUIET_ZONE * 2 : 0;

  return (
    <section
      aria-label="How to join"
      className={
        hero
          ? "flex flex-1 flex-col items-center justify-center gap-5 rounded-card bg-surface p-8"
          : "flex flex-col items-center gap-3 rounded-card bg-surface p-4"
      }
    >
      {hero && <h2 className="text-title1 font-semibold">Scan to join the trip</h2>}
      <div className={hero ? "aspect-square w-full max-w-[26rem]" : "aspect-square w-full max-w-[15rem]"}>
        {qr && (
          <svg viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${box} ${box}`} role="img" aria-label={`QR code to join room ${code}`} className="h-full w-full rounded-sm">
            <rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={box} height={box} fill="#FFFFFF" />
            <path d={qr.d} fill="#000000" shapeRendering="crispEdges" />
          </svg>
        )}
      </div>
      <p className={hero ? "text-title3 text-muted" : "text-subhead text-muted"}>
        Scan, or go to {origin.replace(/^https?:\/\//, "")}/j and enter
      </p>
      <p
        className={hero ? "money text-mega font-bold tracking-[0.15em]" : "money text-display font-bold tracking-[0.15em]"}
        aria-label={`Room code ${code.split("").join(" ")}`}
      >
        {code}
      </p>
    </section>
  );
}
