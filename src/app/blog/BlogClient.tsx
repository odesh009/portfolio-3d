'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { BlogPostMetadata } from '@/lib/markdown';
import type { WritingTopic } from '@/components/Blog/WritingHero3D';

const WritingHero3D = dynamic(
  () => import('@/components/Blog/WritingHero3D'),
  { ssr: false }
);

function postToTopic(post: BlogPostMetadata | null): WritingTopic {
  if (!post) return 'agents';
  const slug = post.slug.toLowerCase();
  const tags = post.tags.join(' ').toLowerCase();
  if (
    slug.includes('agritech') ||
    slug.includes('spirulina') ||
    tags.includes('farming') ||
    tags.includes('agri')
  ) {
    return 'agritech';
  }
  if (slug.includes('mcp') || slug.includes('code-review') || tags.includes('mcp')) {
    return 'tooling';
  }
  return 'agents';
}

interface BlogClientProps {
  blogPosts: BlogPostMetadata[];
}

const POST_COVER_MAP: Record<string, { src: string; alt: string }> = {
  'effective-ai-usage': {
    src: '/blog/images/job-scorecard.svg',
    alt: 'Three properties decide whether a job is worth automating: frequency, blocking, and cost of mistakes',
  },
  'five-questions-ai-agent-funded': {
    src: '/blog/images/trace-not-log.svg',
    alt: 'A log records flat events while a trace records each step as a timed tree',
  },
  'personal-ai-agent-stack': {
    src: '/blog/images/agent-control-data-plane.svg',
    alt: 'Control plane and data plane separated by a git diff',
  },
  'ai-powered-code-review': {
    src: '/blog/images/mcp-architecture.svg',
    alt: 'MCP architecture diagram for automated pull request reviews',
  },
  'bitbucket-mcp-server': {
    src: '/blog/images/bitbucket-mcp-diagram.svg',
    alt: 'Bitbucket MCP integration diagram',
  },
  'jira-mcp-server': {
    src: '/blog/images/jira-mcp-diagram.svg',
    alt: 'JIRA MCP automation flow diagram',
  },
  'future-of-agritech': {
    src: '/blog/images/smart-farm-ecosystem.svg',
    alt: 'Smart farm ecosystem diagram',
  },
};

function formatDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = parsed
    .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
  const year = parsed.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export default function BlogClient({ blogPosts }: BlogClientProps) {
  const [hoveredPost, setHoveredPost] = useState<BlogPostMetadata | null>(null);
  const sortedPosts = [...blogPosts].sort((a, b) => {
    const timeA = Date.parse(a.date) || 0;
    const timeB = Date.parse(b.date) || 0;
    if (timeB !== timeA) return timeB - timeA;
    return b.slug.localeCompare(a.slug);
  });
  const latestPost = sortedPosts[0] ?? null;
  const remainingPosts = latestPost
    ? sortedPosts.filter((p) => p.slug !== latestPost.slug)
    : sortedPosts;
  const activeTopic = postToTopic(hoveredPost);

  const latestCover = latestPost
    ? POST_COVER_MAP[latestPost.slug] ?? {
        src: '/blog/images/agent-control-data-plane.svg',
        alt: latestPost.title,
      }
    : null;

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-6 sm:pt-8 pb-16">
      <div className="dossier-container">
        {/* Header band with interactive 3D writing workbench */}
        <header className="pb-7 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="lg:col-span-7 max-w-[64ch]">
            <p className="dossier-mono-label text-[var(--copper)]">
              WRITING / 2026
            </p>
            <h1 className="dossier-display mt-3 text-[clamp(2.1rem,3.8vw,3.35rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              Notes from the work.
            </h1>
            <p className="mt-4 text-[16.5px] leading-[1.6] text-[var(--ink-70)] max-w-[58ch]">
              Long-form notes on agent memory, agent stacks, MCP tooling and why
              most of them fail in public. Hover any essay to shift the 3D bench.
            </p>
            <p className="mt-5 dossier-mono-label tabular-nums text-[var(--ink-50)]">
              {blogPosts.length} essays · 2024–2026
            </p>
          </div>

          <div className="lg:col-span-5">
            <WritingHero3D
              topic={activeTopic}
              activeTitle={hoveredPost?.title ?? null}
            />
          </div>
        </header>

        {/* Latest post (7 cols with SVG cover) */}
        {latestPost && latestCover && (
          <section
            aria-label="Latest essay"
            className="py-8 lg:py-10 border-b border-[var(--line)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              <Link
                href={`/blog/${latestPost.slug}`}
                onMouseEnter={() => setHoveredPost(latestPost)}
                onMouseLeave={() => setHoveredPost(null)}
                className="group lg:col-span-7 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper)] p-4 sm:p-6 flex items-center justify-center group-hover:border-[var(--copper)] transition-colors">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={latestCover.src}
                    alt={latestCover.alt}
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 dossier-mono-label">
                  <span className="text-[var(--copper)]">
                    {latestPost.tags[0] || 'Essay'}
                  </span>
                  <span className="text-[var(--ink-50)]">·</span>
                  <span className="tabular-nums text-[var(--ink-50)]">
                    {formatDate(latestPost.date)}
                  </span>
                  {latestPost.readTime && (
                    <>
                      <span className="text-[var(--ink-50)]">·</span>
                      <span className="text-[var(--ink-50)]">
                        {latestPost.readTime}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="mt-3 text-[28px] sm:text-[34px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                  {latestPost.title}
                </h2>
              </Link>

              <div className="lg:col-span-5 lg:pt-2 flex flex-col justify-between gap-6">
                <div>
                  <p className="dossier-mono-label tabular-nums text-[var(--ink-50)]">
                    LATEST ESSAY · {String(sortedPosts.length).padStart(2, '0')}
                  </p>
                  <p className="mt-3 text-[16px] leading-[1.7] text-[var(--ink-70)]">
                    {latestPost.excerpt}
                  </p>
                </div>

                <div className="pt-5 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
                  <span className="dossier-mono-label text-[var(--ink-50)]">
                    {latestPost.tags.slice(0, 3).join(' · ')}
                  </span>
                  <Link
                    href={`/blog/${latestPost.slug}`}
                    className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--copper)] hover:text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <span>Read essay</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Remaining posts as hairline rows sorted descending with reverse numbering */}
        <section aria-label="All essays" className="mt-4">
          <div className="border-t border-[var(--line)]">
            {remainingPosts.map((post, idx) => {
              const postNumber = String(remainingPosts.length - idx).padStart(2, '0');
              return (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                onMouseEnter={() => setHoveredPost(post)}
                onMouseLeave={() => setHoveredPost(null)}
                className="group grid grid-cols-12 items-baseline gap-3 sm:gap-4 py-6 border-b border-[var(--line)] transition-all duration-200 hover:translate-x-1 hover:border-[var(--line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
              >
                <span className="col-span-2 sm:col-span-1 dossier-mono-label tabular-nums text-[var(--ink-50)]">
                  {postNumber}
                </span>

                <span className="col-span-10 sm:col-span-7 text-[20px] leading-[1.35] font-medium text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                  {post.title}
                </span>

                <span className="col-span-12 sm:col-span-4 flex items-center sm:justify-end gap-4 dossier-mono-label pl-[16.666%] sm:pl-0">
                  <span className="text-[var(--copper)]">
                    {post.tags[0] || 'Note'}
                  </span>
                  <span className="tabular-nums text-[var(--ink-50)]">
                    {formatDate(post.date)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[var(--ink-50)] group-hover:text-[var(--copper)] transition-colors"
                  >
                    →
                  </span>
                </span>
              </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
