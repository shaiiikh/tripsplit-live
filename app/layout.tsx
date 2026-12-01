// Root layout: system fonts, light by default with a Dark or Automatic choice (applied
// before the first paint), and a viewport that reaches under the notch (content is kept
// clear with the safe-area utilities).
import type { Metadata, Viewport } from "next";
import { themeScript } from "@/lib/design/theme";
import { palette } from "@/lib/design/tokens";
import "./globals.css";

const siteUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "TripSplit Live",
  description: "Split a group trip live: join from your phone, see your share, mark what you paid.",
  // Opened from the home screen it runs full screen, with the app name under the icon.
  appleWebApp: { capable: true, title: "tripsplit", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android Chrome shrinks the layout for the on-screen keyboard, so inputs stay visible.
  interactiveWidget: "resizes-content",
  themeColor: palette.light.bg,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* A build-time constant (lib/design/theme.ts), never user or model text. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
