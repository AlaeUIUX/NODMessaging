import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});
// The brand's other two voices (brand book, part 3): Outfit for the wordmark and
// headlines on the site, Geist Mono for the // notes. The app itself stays in Geist.
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  // Makes the generated link-preview image an absolute URL.
  metadataBase: new URL("https://nod-messaging.vercel.app"),
  title: "nod · Every group on the same page",
  description: "nod is one app for running things with other people: a common place for every group to talk, decide, plan and pay, and a place of your own for what matters to you.",
};

// On a phone the app is the whole page: draw under the notch and home bar
// (the app pads itself with env(safe-area-inset-*)), and let the keyboard
// shrink the layout so the composer stays above it.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAF9" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script (components/brand/theme) paints the page before React loads, so the
    // html and body styles it sets aren't a mismatch.
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
