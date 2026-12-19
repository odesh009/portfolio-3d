import { getAllPosts } from '@/lib/markdown';
import { buildBlogIndexJsonLd } from '@/lib/structured-data';
import BlogClient from './BlogClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Writing — Agentic AI, Enterprise Cloud & MCP | Om Deshmukh',
  description:
    'Long-form engineering essays on agentic AI, MCP tooling, enterprise cloud architecture, and AgriTech by Om Deshmukh.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'Writing — Agentic AI, Enterprise Cloud & MCP | Om Deshmukh',
    description:
      'Long-form engineering essays on agentic AI, MCP tooling, enterprise cloud architecture, and AgriTech by Om Deshmukh.',
    url: '/blog',
    siteName: 'Om Deshmukh',
    type: 'website',
    images: [
      {
        url: '/blog/images/og/default.png',
        width: 1200,
        height: 630,
        alt: 'Om Deshmukh, writing on agent systems and memory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Writing — Agentic AI, Enterprise Cloud & MCP | Om Deshmukh',
    description:
      'Long-form engineering essays on agentic AI, MCP tooling, enterprise cloud architecture, and AgriTech by Om Deshmukh.',
    images: ['/blog/images/og/default.png'],
  },
};

export default function BlogPage() {
  const allPosts = getAllPosts();
  const jsonLd = buildBlogIndexJsonLd(allPosts);

  const blogPosts = allPosts.map((post) => ({
    ...post,
    readTime: post.readTime || '5 min read',
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogClient blogPosts={blogPosts} />
    </>
  );
}
