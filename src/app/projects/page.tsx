import type { Metadata } from 'next';
import { worldContent } from '@/lib/worldContent';
import { buildProjectsJsonLd } from '@/lib/structured-data';
import { getGitHubContributions } from '@/lib/githubContributions';
import ProjectsClient from './ProjectsClient';

export const metadata: Metadata = {
  title: 'Work — Enterprise Cloud, Agentic AI & MCP Systems | Om Deshmukh',
  description:
    'Enterprise architecture, agent tooling and AgriTech prototypes — live, shipped, or both.',
  alternates: { canonical: '/projects' },
  openGraph: {
    title: 'Work — Enterprise Cloud, Agentic AI & MCP Systems | Om Deshmukh',
    description:
      'Enterprise architecture, agent tooling and AgriTech prototypes — live, shipped, or both.',
    url: '/projects',
    siteName: 'Om Deshmukh',
    type: 'website',
    images: [
      {
        url: '/blog/images/og/default.png',
        width: 1200,
        height: 630,
        alt: 'Om Deshmukh — Work in enterprise cloud and agentic AI',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Work — Enterprise Cloud, Agentic AI & MCP Systems | Om Deshmukh',
    description:
      'Enterprise architecture, agent tooling and AgriTech prototypes — live, shipped, or both.',
    images: ['/blog/images/og/default.png'],
  },
};

export default async function ProjectsPage() {
  const { projects } = worldContent;
  const jsonLd = buildProjectsJsonLd(projects);
  const githubStats = await getGitHubContributions('odesh009');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProjectsClient projects={projects} githubStats={githubStats} />
    </>
  );
}
