import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
  description:
    'Contact Om Deshmukh about enterprise cloud architecture, Salesforce modernisation, production AI agents, MCP tooling, or AgriTech.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
    description:
      'Start with context: the problem or role, your timeline, and any useful links.',
    url: '/contact',
    siteName: 'Om Deshmukh',
    type: 'website',
    images: [
      {
        url: '/blog/images/og/default.png',
        width: 1200,
        height: 630,
        alt: 'Om Deshmukh — Solution Architect',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Om Deshmukh — Solution Architect, Enterprise Cloud & Agentic AI',
    description:
      'Start with context: the problem or role, your timeline, and any useful links.',
    images: ['/blog/images/og/default.png'],
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
