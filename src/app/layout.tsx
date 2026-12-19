import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Orbitron, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./syntax-highlighting.css";
import { Navigation } from "@/components/Navigation/Navigation";
import { Footer } from "@/components/Navigation/Footer";
import { ScrollManager } from "@/components/Navigation/ScrollManager";
import Analytics from "@/components/Analytics/Analytics";
import { CursorTrace } from "@/components/dossier/CursorTrace";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://omdeshmukh.com"),
  title: "Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI",
  description: "Solution architect with 11.5 years in enterprise Salesforce and cloud systems, currently leading CRM modernisation at Synechron and building production AI agents & MCP tooling.",
  keywords: ["portfolio", "solution architect", "agentic AI", "MCP", "Salesforce architect", "cloud architecture", "AWS", "AgriTech", "Synechron"],
  authors: [{ name: "Om Deshmukh" }],
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-180.png",
    shortcut: "/icons/favicon.ico",
  },
  openGraph: {
    title: "Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI",
    description: "11.5 years in enterprise Salesforce & cloud architecture — building production AI agents and MCP tooling.",
    type: "website",
    url: "/",
    siteName: "Om Deshmukh",
    images: [{ url: "/blog/images/og/default.png", width: 1200, height: 630, alt: "Om Deshmukh — Solution Architect" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI",
    description: "11.5 years in enterprise Salesforce & cloud architecture — building production AI agents and MCP tooling.",
    images: ["/blog/images/og/default.png"],
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${orbitron.variable} ${instrumentSerif.variable} antialiased bg-[var(--ground)] text-[var(--ink)] min-h-screen flex flex-col`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--ground)] focus:text-[var(--ink)] focus:font-mono focus:text-[11px] focus:uppercase focus:tracking-[0.16em] focus:outline-none focus:ring-2 focus:ring-[var(--copper)] focus:ring-offset-2 focus:ring-offset-[var(--ground)]"
        >
          Skip to main content
        </a>
        <Navigation />
        <CursorTrace />
        <ScrollManager />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
