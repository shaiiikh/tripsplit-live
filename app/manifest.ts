// Web app manifest: "Add to Home Screen" gives TripSplit its own icon and opens it full
// screen, like an installed app.
import type { MetadataRoute } from "next";
import { palette } from "@/lib/design/tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TripSplit Live",
    short_name: "tripsplit",
    description: "Plan a group trip, see everyone's share and watch it fill up live.",
    start_url: "/j",
    display: "standalone",
    background_color: palette.light.bg,
    theme_color: palette.light.bg,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
