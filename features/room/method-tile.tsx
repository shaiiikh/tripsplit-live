// A payment method as a tile: the brand's own logo where there is one, otherwise its
// generic icon in a tinted square.
import { IconTile } from "@/components/ui/icon-tile";
import { paymentMethodIcon, paymentMethodLogo, type PaymentMethod } from "./labels";

export function MethodTile({ method, size = "md" }: { method: PaymentMethod; size?: "md" | "lg" }) {
  const logo = paymentMethodLogo[method];
  if (logo) {
    return (
      <IconTile tone="white" size={size} className="ring-1 ring-separator">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static WebP, no JS needed */}
        <img src={logo} alt="" width={96} height={96} loading="lazy" decoding="async" className="size-full object-cover" />
      </IconTile>
    );
  }
  const Icon = paymentMethodIcon[method];
  return (
    <IconTile tone="neutral" size={size}>
      <Icon />
    </IconTile>
  );
}
