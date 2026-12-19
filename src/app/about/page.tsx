import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { siteContent } from '@/lib/siteContent';
import { AboutClient } from '@/components/about/AboutClient';
import { OffClockSection } from '@/components/dossier/OffClockSection';
import { RecommendationsSection } from '@/components/dossier/RecommendationsSection';
import { ContactSection } from '@/components/dossier/ContactSection';

export const metadata: Metadata = {
  alternates: { canonical: '/about' },
  title: 'About Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
  description:
    'About Om Deshmukh: 11.5 years of enterprise architecture, Salesforce platforms, AWS cloud, agentic AI systems, writing, and modern farming.',
  openGraph: {
    title: 'About Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
    description: 'Enterprise architecture, agentic AI, Salesforce platforms & AgriTech.',
    type: 'website',
    url: '/about',
    siteName: 'Om Deshmukh',
    images: [
      {
        url: '/images/portrait/om-2026.jpg',
        width: 1200,
        height: 798,
        alt: 'Om Deshmukh',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
    description: 'Enterprise architecture, agentic AI, Salesforce platforms & AgriTech.',
    images: ['/images/portrait/om-2026.jpg'],
  },
};

function resolvePortraitSrc(preferred: string | null): string {
  if (preferred && preferred.startsWith('/')) {
    const publicFile = path.join(process.cwd(), 'public', preferred.replace(/^\/+/, ''));
    if (fs.existsSync(publicFile)) return preferred;
  }
  return '/images/portrait/om-2026.jpg';
}

export default function AboutPage() {
  const portraitSrc = resolvePortraitSrc(siteContent.now.portraitCutout);

  return (
    <div className="relative min-h-screen bg-[var(--ground)] text-[var(--ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] dossier-grain"
      />

      <div className="relative z-[2]">
        <AboutClient site={siteContent} portraitSrc={portraitSrc} />
        <OffClockSection offClock={siteContent.offClock} />
        <RecommendationsSection recommendations={siteContent.recommendations} />
        <ContactSection contact={siteContent.contact} meta={siteContent.meta} />
      </div>
    </div>
  );
}
