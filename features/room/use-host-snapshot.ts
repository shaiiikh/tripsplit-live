"use client";
// Keeps the projector in sync. It fetches a snapshot on load and as soon as the Realtime
// channel connects, then on every "changed" ping: the first ping refreshes at once, and
// pings within the next 500 ms are folded into one trailing refresh. A response older
// than what is on screen is ignored, so totals never count backwards. If the channel
// drops, it shows "reconnecting" and polls every 5 seconds. It also refreshes when the
// room's 3-hour clock runs out, because nothing pings at that moment.
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { HostSnapshot } from "./host-snapshot";

export type Connection = "connecting" | "live" | "reconnecting";
type Load = { status: "loading" } | { status: "error" } | { status: "ready"; snapshot: HostSnapshot | null };

const THROTTLE_MS = 500;
const FALLBACK_POLL_MS = 5000;

export function useHostSnapshot() {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [connection, setConnection] = useState<Connection>("connecting");
  const lastRefresh = useRef(0);
  const trailing = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now();
    try {
      const res = await fetch("/api/host/snapshot", { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const next = ((await res.json()) as { snapshot: HostSnapshot | null }).snapshot;
      setLoad((prev) => {
        const shown = prev.status === "ready" ? prev.snapshot : null;
        // Same room, older version: a late response. Keep what is on screen.
        if (next && shown && next.roomId === shown.roomId && next.state.version < shown.state.version) return prev;
        return { status: "ready", snapshot: next };
      });
    } catch {
      setLoad((prev) => (prev.status === "ready" ? prev : { status: "error" }));
    }
  }, []);

  const onPing = useCallback(() => {
    const since = Date.now() - lastRefresh.current;
    if (since >= THROTTLE_MS) {
      void refresh();
      return;
    }
    if (trailing.current) return;
    trailing.current = setTimeout(() => {
      trailing.current = null;
      void refresh();
    }, THROTTLE_MS - since);
  }, [refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const snapshot = load.status === "ready" ? load.snapshot : null;
  const topic = snapshot?.realtimeTopic;
  const expiresAt = snapshot?.state.expires_at;

  useEffect(() => {
    if (!topic) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`room:${topic}`)
      .on("broadcast", { event: "changed" }, onPing)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnection("live");
          void refresh();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnection("reconnecting");
        }
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [topic, refresh, onPing]);

  useEffect(() => {
    if (connection === "live") return;
    const id = setInterval(() => void refresh(), FALLBACK_POLL_MS);
    return () => clearInterval(id);
  }, [connection, refresh]);

  useEffect(() => {
    if (!expiresAt) return;
    const wait = new Date(expiresAt).getTime() - Date.now() + 1000;
    if (wait <= 0 || wait > 4 * 60 * 60 * 1000) return;
    const id = setTimeout(() => void refresh(), wait);
    return () => clearTimeout(id);
  }, [expiresAt, refresh]);

  return { load, connection, refresh };
}
