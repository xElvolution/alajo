import type { Metadata, Viewport } from "next";
import { Archivo, Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { themeScript } from "@/lib/theme";
import { APP_URL } from "@/lib/links";

/** Archivo (stretched) for headlines and figures, Hanken Grotesk for text, JetBrains Mono for chip bits and hashes. */
const wide = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Alajo · The savings circle nobody can run off with",
  description: "Ajo and esusu with no collector. Payout order, payments and penalties run in a TapeOut circuit on X Layer, paid in USDT0.",
  metadataBase: new URL(APP_URL),
  openGraph: { type: "website", siteName: "Alajo", url: APP_URL, title: "Alajo · The savings circle nobody can run off with", description: "Ajo and esusu with no collector. Payout order, payments and penalties run in a TapeOut circuit on X Layer, paid in USDT0." },
  twitter: { card: "summary", title: "Alajo · The savings circle nobody can run off with", description: "Ajo and esusu with no collector. Payout order, payments and penalties run in a TapeOut circuit on X Layer, paid in USDT0." },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#120e0b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${wide.variable} ${text.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
