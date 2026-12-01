// zod schemas for joining a trip and marking a payment. The same rules run in the browser
// (instant feedback) and on the server (the real check).
import { z } from "zod";
import { parseAmount, amountErrorMessage } from "@/lib/money/amount";
import { paymentMethodSchema } from "@/features/room/schemas";
import { EMOJIS, nameProblem, normalizeName } from "./name";

export { EMOJIS };

export const firstNameSchema = z.string().transform((raw, ctx) => {
  const problem = nameProblem(raw);
  if (problem) {
    ctx.addIssue({ code: "custom", message: problem });
    return z.NEVER;
  }
  return normalizeName(raw);
});

export const joinSchema = z.object({
  code: z.string().trim().regex(/^\d{4}$/, "The room code is 4 digits."),
  firstName: firstNameSchema,
  emoji: z.enum(EMOJIS, { message: "Pick an emoji." }),
});

export const amountSchema = z.string().transform((text, ctx) => {
  const parsed = parseAmount(text);
  if (parsed.ok) return parsed.value;
  ctx.addIssue({ code: "custom", message: amountErrorMessage[parsed.error], params: { error: parsed.error } });
  return z.NEVER;
});

export const paySchema = z.object({
  code: z.string().regex(/^\d{4}$/),
  amount: amountSchema,
  method: paymentMethodSchema,
  idempotencyKey: z.uuid(),
});
