// The three trip cost categories with the same icon and colour everywhere (the phone's
// Trip tab and the projector's donut): green transport, blue hotel, orange food. Each
// colour passes 3:1 on cards (tested) and always comes with an icon and a text label.
import { BedDouble, Bus, UtensilsCrossed } from "lucide-react";
import type { PublicState } from "./schemas";

export const categories = [
  { key: "transport", label: "Transport", icon: Bus, text: "text-cat-transport", stroke: "stroke-cat-transport", bg: "bg-cat-transport" },
  { key: "hotel", label: "Hotel", icon: BedDouble, text: "text-cat-hotel", stroke: "stroke-cat-hotel", bg: "bg-cat-hotel" },
  { key: "food", label: "Food", icon: UtensilsCrossed, text: "text-cat-food", stroke: "stroke-cat-food", bg: "bg-cat-food" },
] as const;

export function categoryAmounts(state: Pick<PublicState, "transport_pkr" | "hotel_pkr" | "food_pkr">) {
  const amounts = { transport: state.transport_pkr, hotel: state.hotel_pkr, food: state.food_pkr };
  const total = amounts.transport + amounts.hotel + amounts.food;
  return categories.map((c) => ({ ...c, amount: amounts[c.key], share: total > 0 ? amounts[c.key] / total : 0 }));
}
