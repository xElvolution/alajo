import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { DocsShell } from "@/components/DocsShell";
import { DOCS_URL } from "@/lib/links";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Alajo Docs", template: "%s · Alajo Docs" },
  description: "How Alajo savings circles work: seats, bonds, the TapeOut chip, contracts and on-chain records.",
  metadataBase: new URL(DOCS_URL),
  openGraph: { type: "website", siteName: "Alajo", url: DOCS_URL, title: "Alajo Docs", description: "How Alajo savings circles work: seats, bonds, the TapeOut chip, contracts and on-chain records." },
  twitter: { card: "summary", title: "Alajo Docs", description: "How Alajo savings circles work: seats, bonds, the TapeOut chip, contracts and on-chain records." },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0b0d10", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body><DocsShell>{children}</DocsShell></body>
    </html>
  );
}
