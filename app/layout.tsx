// Root layout: system fonts, light and dark mode from the phone's setting, and a viewport
// that reaches under the notch (content is kept clear with the safe-area utilities).
import type { Metadata, Viewport } from "next";
import { palette } from "@/lib/design/tokens";
import "./globals.css";

const siteUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "TripSplit Live",
  description: "Split a group trip live: join from your phone, see your share, mark what you paid.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android Chrome shrinks the layout for the on-screen keyboard, so inputs stay visible.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: palette.light.bg },
    { media: "(prefers-color-scheme: dark)", color: palette.dark.bg },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
