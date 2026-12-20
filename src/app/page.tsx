import type { Metadata } from 'next';
import { LandingExperience } from '@/components/landing/LandingExperience';
import { getAllPosts } from '@/lib/markdown';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: 'Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI',
  description:
    'Solution architect with 11.5 years in Salesforce and cloud systems — currently leading CRM modernisation at Synechron while building autonomous AI agents and MCP tooling.',
  openGraph: {
    title: 'Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI',
    description:
      'Leading enterprise CRM modernisation by day, building production AI agents & MCP servers by night.',
    type: 'website',
    url: '/',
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
    title: 'Om Deshmukh | Solution Architect — Enterprise Cloud & Agentic AI',
    description:
      'Leading enterprise CRM modernisation by day, building production AI agents & MCP servers by night.',
    images: ['/images/portrait/om-2026.jpg'],
  },
};

export default function Home() {
  return (
    <>
      <link
        rel="preload"
        href="/models/character/om-avatar-home.glb"
        as="fetch"
        crossOrigin="anonymous"
      />
      <LandingExperience essayCount={getAllPosts().length} />
    </>
  );
}
