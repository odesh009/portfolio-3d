'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Search, X } from 'lucide-react';
import type { BlogPostMetadata } from '@/lib/markdown';
import {
  BlogTileWatermark,
  WritingPageBackdrop,
  motifForIndex,
} from '@/components/Blog/WritingWatermark';

type WritingTopic = 'agents' | 'tooling' | 'agritech';
type FilterKey = 'all' | WritingTopic | 'cloud';

const FILTER_OPTIONS: ReadonlyArray<{
  key: FilterKey;
  label: string;
  dotClass: string;
}> = [
  { key: 'all', label: 'All', dotClass: 'bg-[var(--cyan)]' },
  { key: 'agents', label: 'AI & Agents', dotClass: 'bg-[#22D3EE]' },
  { key: 'tooling', label: 'MCP & Tooling', dotClass: 'bg-[#60A5FA]' },
  { key: 'agritech', label: 'AgriTech', dotClass: 'bg-[#34D399]' },
  { key: 'cloud', label: 'Cloud', dotClass: 'bg-[#818CF8]' },
];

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

function getPostTrackKey(post: BlogPostMetadata): Exclude<FilterKey, 'all'> {
  const slug = post.slug.toLowerCase();
  const tags = post.tags.join(' ').toLowerCase();
  if (slug.includes('cloud') || tags.includes('aws') || tags.includes('cloud')) {
    return 'cloud';
  }
  return postToTopic(post);
}

function getTrackMeta(key: Exclude<FilterKey, 'all'>) {
  return FILTER_OPTIONS.find((opt) => opt.key === key) ?? FILTER_OPTIONS[1];
}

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

interface BlogClientProps {
  blogPosts: BlogPostMetadata[];
}

export default function BlogClient({ blogPosts }: BlogClientProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const sortedPosts = useMemo(
    () =>
      [...blogPosts].sort((a, b) => {
        const timeA = Date.parse(a.date) || 0;
        const timeB = Date.parse(b.date) || 0;
        if (timeB !== timeA) return timeB - timeA;
        return b.slug.localeCompare(a.slug);
      }),
    [blogPosts]
  );

  const numberedPosts = useMemo(
    () =>
      sortedPosts.map((post, idx) => ({
        post,
        number: String(sortedPosts.length - idx).padStart(2, '0'),
        isLatest: idx === 0,
        track: getPostTrackKey(post),
      })),
    [sortedPosts]
  );

  const totalMinutes = useMemo(
    () => sortedPosts.reduce((sum, p) => sum + (p.readMinutes ?? 5), 0),
    [sortedPosts]
  );

  const totalWords = useMemo(
    () => sortedPosts.reduce((sum, p) => sum + (p.wordCount ?? (p.readMinutes ?? 5) * 220), 0),
    [sortedPosts]
  );

  const avgMinutes = useMemo(
    () => (sortedPosts.length > 0 ? Math.max(1, Math.round(totalMinutes / sortedPosts.length)) : 0),
    [sortedPosts.length, totalMinutes]
  );

  const conceptTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of sortedPosts) {
      for (const rawTag of post.tags) {
        const tag = rawTag.trim();
        if (!tag) continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));
  }, [sortedPosts]);

  const safeSpotlightIndex =
    numberedPosts.length > 0 ? spotlightIndex % numberedPosts.length : 0;
  const spotlightItem = numberedPosts[safeSpotlightIndex] ?? null;

  const query = searchQuery.trim().toLowerCase();
  const isDefaultView = activeFilter === 'all' && query === '';

  const visibleItems = useMemo(
    () =>
      numberedPosts.filter(({ post, track }) => {
        if (activeFilter !== 'all' && track !== activeFilter) return false;
        if (!query) return true;
        const haystack = `${post.title} ${post.excerpt} ${post.tags.join(' ')} ${(post.sections ?? []).join(' ')}`.toLowerCase();
        return haystack.includes(query);
      }),
    [numberedPosts, activeFilter, query]
  );

  const latestItem = isDefaultView ? numberedPosts[0] ?? null : null;
  const gridItems = isDefaultView ? numberedPosts.slice(1) : visibleItems;

  return (
    <div className="relative min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-6 sm:pt-10 pb-20">
      <WritingPageBackdrop />
      <div className="dossier-container relative z-10">
        {/* Holographic Command Masthead + Transmissions Telemetry HUD */}
        <header className="pb-8 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 max-w-[60ch]">
            <p className="dossier-mono-label text-[var(--cyan)]">
              SEC-03 // TRANSMISSIONS · 2026
            </p>
            <h1 className="dossier-display mt-3 text-[clamp(2.2rem,3.8vw,3.4rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              Notes from{' '}
              <span className="text-cyan-300 holo-glow-text">the work.</span>
            </h1>
            <p className="mt-4 text-[16.5px] leading-[1.68] text-[var(--ink-70)] max-w-[54ch]">
              Long-form engineering essays on agent stacks, graph memory, funding
              gates, MCP tooling, cloud architecture, and AgriTech.
            </p>
            <p className="mt-5 dossier-mono-label tabular-nums text-[var(--ink-50)]">
              {sortedPosts.length} essays · {totalMinutes} min reading · 2024–2026
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="relative holo-panel p-5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t-2 border-l-2 border-cyan-400"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t-2 border-r-2 border-cyan-400"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-cyan-400"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-cyan-400"
              />

              {/* Header */}
              <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em]">
                <span className="inline-flex items-center gap-2 text-cyan-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
                  SIGNAL DISPATCH // BRIEFING
                </span>
                {numberedPosts.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSpotlightIndex((prev) => (prev + 1) % numberedPosts.length)
                    }
                    className="inline-flex items-center gap-1.5 rounded border border-cyan-400/25 bg-cyan-400/5 px-2 py-0.5 text-[9px] text-cyan-300 transition-colors hover:border-cyan-400/60 hover:bg-cyan-400/15 cursor-pointer"
                    title="Cycle spotlighted essay"
                  >
                    <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Cycle</span>
                  </button>
                )}
              </div>

              {/* Active Spotlight Transmission */}
              {spotlightItem && (
                <div className="mt-3.5 border-t border-cyan-400/15 pt-3.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--ink-50)] tabular-nums">
                    <span className="text-cyan-300">
                      LOG #{spotlightItem.number}
                      {spotlightItem.isLatest ? ' · LATEST' : ''}
                    </span>
                    <span>
                      {spotlightItem.post.readTime}
                      {spotlightItem.post.sections?.length
                        ? ` · ${spotlightItem.post.sections.length} SEC`
                        : ''}
                    </span>
                  </div>
                  <Link
                    href={`/blog/${spotlightItem.post.slug}`}
                    className="group mt-2 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <p className="text-[14.5px] leading-[1.35] font-medium text-[var(--ink)] transition-colors group-hover:text-cyan-300 line-clamp-2">
                      {spotlightItem.post.title}
                    </p>
                    <p className="mt-1.5 text-[12px] leading-[1.55] text-[var(--ink-70)] line-clamp-2">
                      {spotlightItem.post.excerpt}
                    </p>
                    <span className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                      <span>Open transmission</span>
                      <span
                        aria-hidden="true"
                        className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                </div>
              )}

              {/* Reading Telemetry Strip */}
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-cyan-400/15 pt-3">
                <div className="rounded border border-cyan-400/15 bg-slate-950/60 px-2.5 py-1.5">
                  <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                    Words
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-cyan-300 tabular-nums">
                    {(totalWords / 1000).toFixed(1)}k
                  </p>
                </div>
                <div className="rounded border border-cyan-400/15 bg-slate-950/60 px-2.5 py-1.5">
                  <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                    Total Read
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-sky-300 tabular-nums">
                    {totalMinutes}m
                  </p>
                </div>
                <div className="rounded border border-cyan-400/15 bg-slate-950/60 px-2.5 py-1.5">
                  <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                    Avg Read
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold text-emerald-300 tabular-nums">
                    {avgMinutes}m
                  </p>
                </div>
              </div>

              {/* Concept Radar (Cross-cutting Tags) */}
              {conceptTags.length > 0 && (
                <div className="mt-3.5 border-t border-cyan-400/15 pt-3">
                  <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                    <span>CONCEPT RADAR</span>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-cyan-300 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {conceptTags.map(({ tag, count }) => {
                      const isActiveTag =
                        searchQuery.trim().toLowerCase() === tag.toLowerCase();
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={isActiveTag}
                          onClick={() => {
                            setActiveFilter('all');
                            setSearchQuery((prev) =>
                              prev.trim().toLowerCase() === tag.toLowerCase() ? '' : tag
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[9.5px] tracking-[0.06em] transition-colors cursor-pointer ${
                            isActiveTag
                              ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.28)]'
                              : 'border-cyan-400/20 bg-slate-950/55 text-[var(--ink-70)] hover:border-cyan-400/50 hover:text-cyan-200'
                          }`}
                        >
                          <span>{tag}</span>
                          <span className="text-[8.5px] text-[var(--ink-50)] tabular-nums">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Quiet Filter & Search Strip */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div
            role="group"
            aria-label="Filter essays by topic"
            className="flex flex-wrap items-center gap-5 sm:gap-7"
          >
            {FILTER_OPTIONS.map((option) => {
              const isActive = activeFilter === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveFilter(option.key)}
                  className={`relative pb-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                    isActive
                      ? 'text-[var(--copper)]'
                      : 'text-[var(--ink-70)] hover:text-[var(--ink)]'
                  }`}
                >
                  {option.label}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--copper)] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-50)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find an essay..."
              aria-label="Search essays"
              className="w-full rounded-[var(--radius-card)] border border-[var(--line)] bg-transparent py-1.5 pl-8 pr-8 font-mono text-[11px] tracking-[0.04em] text-[var(--ink)] placeholder:text-[var(--ink-50)] focus:border-[var(--copper)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-50)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Minimalist Comfort Editorial Grid (Latest Essay full-width lead + 2-col archive) */}
        <section aria-label="Essays" className="mt-8 space-y-6">
          {/* Calm Lead Card for Latest Essay (09) */}
          {latestItem && (
            <Link
              href={`/blog/${latestItem.post.slug}`}
              className="group relative overflow-hidden block rounded-[var(--radius-card)] border border-[var(--copper)]/40 bg-[var(--surface)]/55 p-6 sm:p-8 lg:p-9 transition-all duration-200 hover:border-[var(--copper)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <BlogTileWatermark motif="pen" large />
              <div className="flex flex-wrap items-center justify-between gap-3 dossier-mono-label">
                <span className="inline-flex items-center gap-2.5 tabular-nums">
                  <span className="text-[var(--copper)]">{latestItem.number}</span>
                  <span className="border border-[var(--copper)]/45 bg-[var(--copper)]/10 px-2 py-0.5 text-[9.5px] text-[var(--copper)]">
                    LATEST ESSAY
                  </span>
                  <span className="text-[var(--ink-50)]">
                    {latestItem.post.tags[0] || 'Essay'}
                  </span>
                </span>
                <span className="tabular-nums text-[var(--ink-50)]">
                  {formatDate(latestItem.post.date)} · {latestItem.post.readTime}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-end">
                <div className="lg:col-span-8">
                  <h2 className="text-[24px] sm:text-[30px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors max-w-[34ch]">
                    {latestItem.post.title}
                  </h2>
                  <p className="mt-3 text-[15.5px] sm:text-[16px] leading-[1.68] text-[var(--ink-70)] max-w-[62ch]">
                    {latestItem.post.excerpt}
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col lg:items-end justify-between gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-[var(--line)]">
                  {latestItem.post.sections && latestItem.post.sections.length > 0 && (
                    <p className="text-[12.5px] leading-[1.55] text-[var(--ink-50)] lg:text-right">
                      Covers: {latestItem.post.sections.slice(0, 2).join(' · ')}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--copper)]">
                    <span>Read essay</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* Balanced 2-Column Editorial Cards (08 down to 01) */}
          {gridItems.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-[var(--line)] py-16 text-center">
              <p className="dossier-mono-label text-[var(--ink-50)]">
                No essays match your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--copper)] hover:underline cursor-pointer"
              >
                Show all essays
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {gridItems.map(({ post, number, isLatest, track }, idx) => {
                const trackMeta = getTrackMeta(track);
                const sectionCount = post.sections?.length ?? 0;
                return (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className={`group relative overflow-hidden flex flex-col justify-between gap-6 rounded-[var(--radius-card)] border bg-[var(--surface)]/35 p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--surface)]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                      isLatest
                        ? 'border-[var(--copper)]/45 hover:border-[var(--copper)]'
                        : 'border-[var(--line)] hover:border-[var(--copper)]/65'
                    }`}
                  >
                    <BlogTileWatermark motif={motifForIndex(idx + 1)} />
                    <div>
                      <div className="flex items-center justify-between gap-3 dossier-mono-label">
                        <span className="inline-flex items-center gap-2.5">
                          <span className="tabular-nums text-[var(--copper)]">
                            {number}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${trackMeta.dotClass}`}
                          />
                          <span className="text-[var(--ink-70)]">
                            {post.tags[0] || trackMeta.label}
                          </span>
                        </span>
                        <span className="tabular-nums text-[var(--ink-50)]">
                          {formatDate(post.date)}
                        </span>
                      </div>

                      <h2 className="mt-4 text-[20px] sm:text-[22px] leading-[1.3] font-medium tracking-[-0.015em] text-[var(--ink)] group-hover:text-[var(--copper)] transition-colors">
                        {post.title}
                      </h2>

                      <p className="mt-3 text-[14.5px] sm:text-[15px] leading-[1.65] text-[var(--ink-70)] line-clamp-2 max-w-[60ch]">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-3 dossier-mono-label text-[10.5px]">
                      <span className="tabular-nums text-[var(--ink-50)]">
                        {post.readTime}
                        {sectionCount > 0 ? ` · ${sectionCount} sections` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[var(--ink-70)] group-hover:text-[var(--copper)] transition-colors">
                        <span>Read essay</span>
                        <span
                          aria-hidden="true"
                          className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                        >
                          →
                        </span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
