"use client";
// Keeps one phone up to date without Realtime: it polls every 3 seconds while the page is
// visible, asks with the last ETag so unchanged rooms cost almost nothing, and refetches
// at once on focus, when the network comes back and after the phone's own actions.
// After two failed polls in a row it reports "reconnecting" and keeps the last data.
import { useCallback, useEffect, useRef, useState } from "react";
import type { PhoneState } from "./phone-state";

type Load =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "error" }
  | { status: "ready"; state: PhoneState };

const POLL_MS = 3000;

export function usePhoneState(code: string) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [reconnecting, setReconnecting] = useState(false);
  const etag = useRef<string | null>(null);
  const failures = useRef(0);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch(`/api/rooms/${code}/state`, {
        cache: "no-store",
        // A stalled request on lab WiFi must not block every later poll.
        signal: AbortSignal.timeout(8000),
        headers: etag.current ? { "If-None-Match": etag.current } : {},
      });
      if (res.status === 404) {
        setLoad({ status: "not_found" });
      } else if (res.status === 304) {
        // unchanged
      } else if (res.ok) {
        etag.current = res.headers.get("ETag");
        setLoad({ status: "ready", state: (await res.json()) as PhoneState });
      } else {
        throw new Error(String(res.status));
      }
      failures.current = 0;
      setReconnecting(false);
    } catch {
      failures.current += 1;
      if (failures.current >= 2) setReconnecting(true);
      setLoad((prev) => (prev.status === "loading" ? { status: "error" } : prev));
    } finally {
      inFlight.current = false;
    }
  }, [code]);

  useEffect(() => {
    void refresh();
    const tick = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    const now = () => void refresh();
    window.addEventListener("focus", now);
    window.addEventListener("online", now);
    document.addEventListener("visibilitychange", now);
    return () => {
      clearInterval(tick);
      window.removeEventListener("focus", now);
      window.removeEventListener("online", now);
      document.removeEventListener("visibilitychange", now);
    };
  }, [refresh]);

  return { load, reconnecting, refresh };
}
