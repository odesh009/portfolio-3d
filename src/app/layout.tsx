import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import "./syntax-highlighting.css";
import { Navigation } from "@/components/Navigation/Navigation";
import { Footer } from "@/components/Navigation/Footer";
import Analytics from "@/components/Analytics/Analytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://omdeshmukh.com"),
  title: "From Circuits to Soil | Om Deshmukh's Journey",
  description: "A journey from IT engineering to AI-driven agriculture. From hardware to cloud to smart farming.",
  keywords: ["portfolio", "developer", "cloud architect", "smart farming", "AI", "agriculture", "Salesforce", "AWS", "AgriTech"],
  authors: [{ name: "Om Deshmukh" }],
  openGraph: {
    title: "From Circuits to Soil | Om Deshmukh's Journey",
    description: "A journey from IT engineering to AI-driven agriculture",
    type: "website",
    url: "/",
    siteName: "Om Deshmukh",
    images: [{ url: "/blog/images/og/default.png", width: 1200, height: 630, alt: "Om Deshmukh, writing on agent systems and memory" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "From Circuits to Soil | Om Deshmukh's Journey",
    description: "A journey from IT engineering to AI-driven agriculture",
    images: ["/blog/images/og/default.png"],
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased bg-[var(--ground)] text-[var(--ink)] min-h-screen flex flex-col`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--ground)] focus:text-[var(--ink)] focus:font-mono focus:text-[11px] focus:uppercase focus:tracking-[0.16em] focus:outline-none focus:ring-2 focus:ring-[var(--copper)] focus:ring-offset-2 focus:ring-offset-[var(--ground)]"
        >
          Skip to main content
        </a>
        <Navigation />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
