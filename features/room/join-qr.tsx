"use client";
// Invite card: a QR code pointing to /j/<code> on this site, the 4-digit code in big type,
// and Copy link / Share buttons (the phone's share sheet where it has one).
// The QR keeps the standard 4-module white border (quiet zone) so phones at the back can
// scan it, and it is drawn as SVG path data, so no HTML is ever injected.
import QRCode from "qrcode";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, Copy, Share } from "lucide-react";
import { Button } from "@/components/ui/button";

const QUIET_ZONE = 4;
const subscribeNever = () => () => {};

export function JoinQr({ code, destination }: { code: string; destination: string }) {
  const origin = useSyncExternalStore(subscribeNever, () => window.location.origin, () => "");
  const url = origin ? `${origin}/j/${code}` : "";
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(subscribeNever, () => typeof navigator.share === "function", () => false);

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

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-label="Invite friends" className="flex flex-col items-center gap-4 rounded-card bg-surface p-5 text-center shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-title3 font-bold">Invite friends to {destination}</h2>
        <p className="text-subhead text-muted">Scan to join, or enter the code at {origin.replace(/^https?:\/\//, "")}/j</p>
      </div>
      <div className="aspect-square w-full max-w-[15rem] rounded-button bg-white p-2">
        {qr && (
          <svg viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${box} ${box}`} role="img" aria-label={`QR code to join room ${code}`} className="h-full w-full">
            <rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={box} height={box} fill="#FFFFFF" />
            <path d={qr.d} fill="#000000" shapeRendering="crispEdges" />
          </svg>
        )}
      </div>
      <p className="money text-[3.5rem] font-bold leading-none tracking-[0.18em]" aria-label={`Room code ${code.split("").join(" ")}`}>
        {code}
      </p>
      <div className="grid w-full grid-cols-2 gap-2">
        <Button variant="secondary" capsule onClick={() => void copy()} disabled={!url}>
          {copied ? <Check key="done" aria-hidden className="pop-in size-5" /> : <Copy key="copy" aria-hidden className="size-5" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
        <Button
          variant="secondary"
          capsule
          disabled={!url || !canShare}
          onClick={() => void navigator.share({ title: `Join the ${destination} trip`, text: `Join our ${destination} trip on TripSplit. Code ${code}`, url }).catch(() => {})}
        >
          <Share aria-hidden className="size-5" />
          Share
        </Button>
      </div>
    </section>
  );
}
