// Checks one name before it is stored or shown (SPEC 5.2). Local rules always run first
// and cost nothing. Then, when AI is on for the room, the guard model labels the name.
// If the model is off, rate limited, failing or returns something unexpected, the name is
// "unchecked" and waits for the host: never approved in bulk, never silently trusted.
import "server-only";
import { randomUUID } from "node:crypto";
import { checkLocally, redact, type Label } from "@/lib/guard/local-rules";
import { chatJson } from "./client";
import { GUARD_PROMPT_VERSION, guardJsonSchema, guardMessages, guardOutputSchema } from "@/prompts/guard.v1";

export type GuardVerdict =
  | { label: "clean"; source: "ai" }
  | { label: "unchecked"; source: "ai_off" | "ai_unavailable" }
  | { label: Label; source: "local" | "ai"; shownAs: string };

const GUARD_TIMEOUT_MS = 5000;

export async function guardName(name: string, opts: { roomId: string | null; requestId: string; aiEnabled: boolean }): Promise<GuardVerdict> {
  const local = checkLocally(name);
  if (local) return { label: local.label, source: "local", shownAs: local.shownAs };
  if (!opts.aiEnabled) return { label: "unchecked", source: "ai_off" };

  const messages = guardMessages(name);
  const result = await chatJson({
    feature: "guard",
    role: "guard",
    roomId: opts.roomId,
    requestId: opts.requestId,
    traceId: randomUUID(),
    promptVersion: GUARD_PROMPT_VERSION,
    messages,
    schema: guardOutputSchema,
    jsonSchema: guardJsonSchema,
    schemaName: "guard",
    maxTokens: 30,
    timeoutMs: GUARD_TIMEOUT_MS,
    deadline: Date.now() + GUARD_TIMEOUT_MS * 2,
    // The name itself is never stored with the call; only its length.
    storedContext: messages.map((m, i) => (i === messages.length - 1 ? { ...m, content: `<name>[${[...name].length} characters]</name>` } : m)),
  });

  if (!result.ok) return { label: "unchecked", source: "ai_unavailable" };
  if (result.data.label === "clean") return { label: "clean", source: "ai" };
  return { label: result.data.label, source: "ai", shownAs: redact(name, result.data.label) };
}
