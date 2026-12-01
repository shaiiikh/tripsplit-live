// Payment method labels and generic icons, in the owner's order. Labels only: no brand
// logos or brand colours, and no account details are ever asked for. Kept free of zod so
// phone pages that only need the labels do not download the validation library.
import { Banknote, CreditCard, Landmark, Nfc, Smartphone, Wallet, Zap, type LucideIcon } from "lucide-react";

export const PAYMENT_METHODS = ["jazzcash", "easypaisa", "sadapay", "nayapay", "raast", "bank_transfer", "cash"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  sadapay: "SadaPay",
  nayapay: "NayaPay",
  raast: "Raast",
  bank_transfer: "Bank transfer",
  cash: "Cash",
};

export const paymentMethodIcon: Record<PaymentMethod, LucideIcon> = {
  jazzcash: Smartphone,
  easypaisa: Wallet,
  sadapay: CreditCard,
  nayapay: Nfc,
  raast: Zap,
  bank_transfer: Landmark,
  cash: Banknote,
};
