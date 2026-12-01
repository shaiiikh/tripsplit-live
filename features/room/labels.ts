// Payment method labels, written the way each brand writes its name, and their logos
// (official app icons in public/brands, 96 px WebP). Bank transfer and cash use generic
// icons. Labels only: no account details are ever asked for or stored.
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

/** Official logo files for the brands; the rest fall back to their generic icon. */
export const paymentMethodLogo: Partial<Record<PaymentMethod, string>> = {
  jazzcash: "/brands/jazzcash.webp",
  easypaisa: "/brands/easypaisa.webp",
  sadapay: "/brands/sadapay.webp",
  nayapay: "/brands/nayapay.webp",
  raast: "/brands/raast.webp",
};
