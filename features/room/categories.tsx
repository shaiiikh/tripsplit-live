// The three trip cost categories, with the same icon and tint shade everywhere (the phone's
// Trip tab and the projector's donut). Shades of the one tint keep the single-accent rule.
import { BedDouble, Bus, UtensilsCrossed } from "lucide-react";
import type { PublicState } from "./schemas";

export const categories = [
  { key: "transport", label: "Transport", icon: Bus, opacity: 1 },
  { key: "hotel", label: "Hotel", icon: BedDouble, opacity: 0.6 },
  { key: "food", label: "Food", icon: UtensilsCrossed, opacity: 0.32 },
] as const;

export function categoryAmounts(state: PublicState) {
  const amounts = { transport: state.transport_pkr, hotel: state.hotel_pkr, food: state.food_pkr };
  const total = amounts.transport + amounts.hotel + amounts.food;
  return categories.map((c) => ({ ...c, amount: amounts[c.key], share: total > 0 ? amounts[c.key] / total : 0 }));
}
