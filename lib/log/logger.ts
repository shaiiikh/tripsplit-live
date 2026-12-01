// Structured server logs: one JSON line per event, always carrying a request id. The same
// id is stored with blocked events and AI calls, so a row in Engineer view can be matched
// to its line in the Vercel logs.
import "server-only";

type Level = "info" | "warn" | "error";

export function newRequestId(): string {
  return crypto.randomUUID();
}

export function log(level: Level, event: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
