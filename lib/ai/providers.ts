// AI providers and prices. Both speak the OpenAI chat completions format: Paranine is the
// primary (docs/DECISIONS.md, AI), Gemini's OpenAI-compatible endpoint is the fallback.
// Settings come from env vars and are checked once; keys never leave the server.
import "server-only";
import { z } from "zod";

export type Provider = "paranine" | "gemini";
export type Role = "guard" | "generate";

const env = z.object({
  AI_BASE_URL: z.url(),
  AI_API_KEY: z.string().min(1),
  AI_MODEL_GENERATE: z.string().min(1),
  AI_MODEL_GUARD: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL_GENERATE: z.string().min(1).optional(),
  GEMINI_MODEL_GUARD: z.string().min(1).optional(),
});

export type ProviderConfig = { provider: Provider; baseUrl: string; apiKey: string; model: string };

/** Null when a setting is missing, so the caller falls back (names wait for the host) instead of crashing. */
export function providerConfig(provider: Provider, role: Role): ProviderConfig | null {
  const parsed = env.safeParse(process.env);
  if (!parsed.success) return null;
  const e = parsed.data;
  if (provider === "paranine") {
    return { provider, baseUrl: e.AI_BASE_URL, apiKey: e.AI_API_KEY, model: role === "guard" ? e.AI_MODEL_GUARD : e.AI_MODEL_GENERATE };
  }
  const model = role === "guard" ? e.GEMINI_MODEL_GUARD : e.GEMINI_MODEL_GENERATE;
  if (!e.GEMINI_API_KEY || !model) return null;
  return { provider, baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", apiKey: e.GEMINI_API_KEY, model };
}

// Paranine's listed prices in PKR per 1M tokens (docs.paranine.com/docs/models, 1 Dec 2026).
// Gemini runs on the free tier, so its cost is null ("free tier" in Engineer view).
const PRICES: Record<string, { input: number; output: number }> = {
  "paranine/qwen3.5-9b": { input: 31.89, output: 47.83 },
  "paranine/gpt-oss-120b(high)": { input: 30.08, output: 150.39 },
};

export function estimateCostPkr(model: string, inputTokens: number, outputTokens: number): number | null {
  const price = PRICES[model];
  if (!price) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
