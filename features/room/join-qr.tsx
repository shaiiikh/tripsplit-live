"use client";
// The join corner: a QR code pointing to /j/<code> on this site, and the 4-digit code in
// big type for people who prefer to type it. The QR keeps the standard 4-module white
// border (quiet zone) so phones at the back can scan it, and it is drawn as SVG path data
// from the qrcode module matrix, so no HTML is ever injected.
import QRCode from "qrcode";
import { useMemo, useSyncExternalStore } from "react";

const QUIET_ZONE = 4;
const subscribeNever = () => () => {};

export function JoinQr({ code }: { code: string }) {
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

  return (
    <section aria-label="How to join" className="flex flex-col items-center gap-3 rounded-card bg-surface p-4">
      <div className="aspect-square w-full max-w-[17rem]">
        {qr && (
          <svg
            viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${qr.size + QUIET_ZONE * 2} ${qr.size + QUIET_ZONE * 2}`}
            role="img"
            aria-label={`QR code to join room ${code}`}
            className="h-full w-full rounded-sm"
          >
            <rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={qr.size + QUIET_ZONE * 2} height={qr.size + QUIET_ZONE * 2} fill="#FFFFFF" />
            <path d={qr.d} fill="#000000" shapeRendering="crispEdges" />
          </svg>
        )}
      </div>
      <p className="text-subhead text-muted">Scan, or go to {origin.replace(/^https?:\/\//, "")}/j</p>
      <p className="money text-display font-bold tracking-[0.15em]" aria-label={`Room code ${code.split("").join(" ")}`}>
        {code}
      </p>
    </section>
  );
}
