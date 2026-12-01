// Design preview: every shared component rendered from the tokens, so a reviewer can
// check light and dark mode (switch the system theme) and every state in one place.
import type { Metadata } from "next";
import { DesignPreview } from "./preview";

export const metadata: Metadata = { title: "Design system · TripSplit Live", robots: { index: false } };

export default function DesignPage() {
  return <DesignPreview />;
}
