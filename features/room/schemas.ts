// zod schemas for rooms: the host's trip setup form, and the shape of the room state the
// database returns. Shared by server actions and screens, so both agree on every field.
import { z } from "zod";
import { parseAmount } from "@/lib/money/amount";
import { checkLocally } from "@/lib/guard/local-rules";
import { PAYMENT_METHODS, paymentMethodLabel, type PaymentMethod } from "./labels";

const MAX_COST_PKR = 5_000_000;

// A trip cost in whole rupees: 0 is allowed (a free hotel), anything else goes through
// the same parser as payments.
const costPkr = z.string().transform((text, ctx) => {
  if (text.trim() === "0") return 0;
  const parsed = parseAmount(text, MAX_COST_PKR);
  if (parsed.ok) return parsed.value;
  ctx.addIssue({
    code: "custom",
    message: parsed.error === "too_large" ? "Up to Rs 5,000,000." : "Whole rupees, like 90000.",
  });
  return z.NEVER;
});

const wholeNumber = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number.`)
    .transform(Number)
    .pipe(z.number().min(min, `${label}: ${min} to ${max}.`).max(max, `${label}: ${min} to ${max}.`));

export const tripSetupSchema = z
  .object({
    destination: z
      .string()
      .trim()
      .min(1, "Add a destination.")
      .max(40, "Up to 40 characters.")
      .refine((d) => !/[0-9\u0660-\u0669\u06f0-\u06f9]{5,}|@/.test(d), "No phone numbers or emails.")
      // The destination reaches the AI prompts, so the same local rules as names apply.
      .refine((d) => checkLocally(d) === null, "Use a place name only."),
    transportPkr: costPkr,
    hotelPkr: costPkr,
    foodPkr: costPkr,
    days: wholeNumber(1, 7, "Days"),
    months: wholeNumber(0, 24, "Months"),
  })
  .refine((s) => s.transportPkr + s.hotelPkr + s.foodPkr >= 1, {
    message: "The trip needs a cost above zero.",
    path: ["transportPkr"],
  });

export type TripSetup = z.output<typeof tripSetupSchema>;

export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export { paymentMethodLabel, type PaymentMethod };

// What `room_public_state` returns (SPEC 4.3.1): no ids of any kind.
export const publicStateSchema = z.object({
  version: z.number(),
  code: z.string(),
  destination: z.string(),
  transport_pkr: z.number(),
  hotel_pkr: z.number(),
  food_pkr: z.number(),
  days: z.number(),
  months: z.number(),
  status: z.enum(["open", "closed"]),
  expires_at: z.string(),
  friends: z.array(
    z.object({
      first_name: z.string(),
      emoji: z.string(),
      paid_pkr: z.number(),
      last_method: paymentMethodSchema.nullable(),
    }),
  ),
});
export type PublicState = z.infer<typeof publicStateSchema>;

export const pendingFriendsSchema = z.array(
  z.object({
    friend_id: z.string(),
    first_name: z.string(),
    emoji: z.string(),
    guard_label: z.enum(["clean", "profanity", "injection", "personal_data", "unchecked"]),
    joined_at: z.string(),
  }),
);
export type PendingFriend = z.infer<typeof pendingFriendsSchema>[number];
