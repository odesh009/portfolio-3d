'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from '@/components/Blog/CodeBlock';
import Comments from '@/components/Blog/Comments';
import { WritingPageBackdrop } from '@/components/Blog/WritingWatermark';

interface BlogPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  author: string;
  authorLink?: string;
  tags: string[];
  featured: boolean;
  content: string;
  readTime?: string;
}

interface RelatedPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime?: string;
  tags: string[];
}

interface BlogPostClientProps {
  post: BlogPost;
  category: 'tech' | 'farming';
  relatedPosts?: RelatedPost[];
}

interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

function slugifyHeading(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'section';
}

function stripMarkdownInline(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .trim();
}

function extractHeadings(markdown: string): HeadingItem[] {
  const lines = markdown.split(/\r?\n/);
  const items: HeadingItem[] = [];
  const counts = new Map<string, number>();
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = stripMarkdownInline(match[2]);
    if (!text) continue;

    const base = slugifyHeading(text);
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    const id = seen === 0 ? base : `${base}-${seen + 1}`;
    items.push({ id, text, level });
  }

  return items;
}

function getPlainText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getPlainText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getPlainText(node.props.children);
  }
  return '';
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

function TagChips({ tags }: { tags: string[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [visibleCount, setVisibleCount] = useState<number>(Math.min(tags.length, 5));

  useLayoutEffect(() => {
    const computeVisible = () => {
      const container = containerRef.current;
      if (!container || tags.length === 0) return;

      const available = container.clientWidth;
      if (available <= 0) return;

      const gap = 8;
      const widths = tags.map((_, i) => measureRefs.current[i]?.offsetWidth ?? 0);
      const totalWidth = widths.reduce((sum, w, i) => sum + w + (i > 0 ? gap : 0), 0);

      if (totalWidth <= available) {
        setVisibleCount(tags.length);
        return;
      }

      const badgeReserve = 44;
      let used = 0;
      let count = 0;
      for (let i = 0; i < widths.length; i++) {
        const nextWidth = used + (i > 0 ? gap : 0) + widths[i];
        if (nextWidth + gap + badgeReserve <= available) {
          used = nextWidth;
          count++;
        } else {
          break;
        }
      }
      setVisibleCount(Math.max(1, count));
    };

    computeVisible();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', computeVisible);
      return () => window.removeEventListener('resize', computeVisible);
    }
    const observer = new ResizeObserver(computeVisible);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [tags]);

  if (tags.length === 0) return null;

  const visibleTags = tags.slice(0, visibleCount);
  const overflowCount = tags.length - visibleTags.length;

  return (
    <div ref={containerRef} className="relative mt-5 max-w-[68ch] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap"
      >
        {tags.map((tag, idx) => (
          <span
            key={tag}
            ref={(el) => {
              measureRefs.current[idx] = el;
            }}
            className="px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] whitespace-nowrap"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="flex flex-nowrap items-center gap-2 overflow-hidden">
        {visibleTags.map((tag) => (
          <span
            key={tag}
            className="px-2.5 py-1 border border-cyan-400/20 bg-cyan-400/[0.06] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-70)] hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            {tag}
          </span>
        ))}
        {overflowCount > 0 && (
          <span className="px-2.5 py-1 border border-[var(--line)] bg-[var(--surface-2)] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)] whitespace-nowrap shrink-0 tabular-nums">
            +{overflowCount}
          </span>
        )}
      </div>
    </div>
  );
}

export default function BlogPostClient({ post, category, relatedPosts = [] }: BlogPostClientProps) {
  const articleRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const compactTitle = post.title.length > 68;

  const headings = useMemo(() => extractHeadings(post.content), [post.content]);
  const [activeId, setActiveId] = useState<string>('__top__');
  const [readPct, setReadPct] = useState<number>(0);

  // Build deterministic queue of IDs per base slug for ReactMarkdown heading renderers
  const markdownBody = useMemo(() => {
    const counts = new Map<string, number>();
    const nextHeadingId = (children: React.ReactNode) => {
      const text = getPlainText(children).trim();
      const base = slugifyHeading(text);
      const seen = counts.get(base) ?? 0;
      counts.set(base, seen + 1);
      return seen === 0 ? base : `${base}-${seen + 1}`;
    };

    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children, ...props }) => {
            const id = nextHeadingId(children);
            return (
              <h2 id={id} className="scroll-mt-24" {...props}>
                {children}
              </h2>
            );
          },
          h3: ({ children, ...props }) => {
            const id = nextHeadingId(children);
            return (
              <h3 id={id} className="scroll-mt-24" {...props}>
                {children}
              </h3>
            );
          },
          p: ({ node, children, ...props }) => {
            const hasImg = node?.children?.some(
              (child) => child.type === 'element' && child.tagName === 'img'
            );
            if (hasImg) {
              return <>{children}</>;
            }
            return <p {...props}>{children}</p>;
          },
          pre: ({ children }) => {
            if (React.isValidElement(children)) {
              const childProps = children.props as {
                className?: string;
                children?: React.ReactNode;
              };
              const match = /language-(\w+)/.exec(childProps.className || '');
              const language = match ? match[1] : 'text';
              const rawCode = String(childProps.children ?? '').replace(/\n$/, '');
              return <CodeBlock language={language} value={rawCode} />;
            }
            return <pre>{children}</pre>;
          },
          code: ({ className, children, ...props }) => (
            <code className={className} {...props}>
              {children}
            </code>
          ),
          img: ({ alt, src, ...props }) => {
            const isSvg = typeof src === 'string' && src.toLowerCase().endsWith('.svg');
            return (
              <figure className="not-prose my-8">
                <div
                  className={`overflow-hidden rounded-[var(--radius-card)] border border-[var(--line)] ${
                    isSvg ? 'bg-[var(--paper)] p-4' : 'bg-[var(--surface)]'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={alt || ''}
                    className="w-full h-auto block"
                    {...props}
                  />
                </div>
                {alt && (
                  <figcaption className="mt-2.5 dossier-mono-label text-[var(--ink-50)]">
                    {alt}
                  </figcaption>
                )}
              </figure>
            );
          },
        }}
      >
        {post.content}
      </ReactMarkdown>
    );
  }, [post.content]);

  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el || compactTitle) return;
    const checkLines = () => {
      el.style.fontSize = '';
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || 48;
      if (el.getBoundingClientRect().height > lineHeight * 3.15) {
        el.style.fontSize = '36px';
      }
    };
    checkLines();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(checkLines);
    observer.observe(el);
    return () => observer.disconnect();
  }, [compactTitle, post.title]);

  // Combined scroll progress + active heading spy
  useEffect(() => {
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const articleEl = articleRef.current;
      const barEl = progressRef.current;
      if (articleEl && barEl) {
        const rect = articleEl.getBoundingClientRect();
        const viewportH = window.innerHeight;
        const total = Math.max(1, articleEl.offsetHeight - viewportH * 0.5);
        const passed = Math.min(total, Math.max(0, 88 - rect.top));
        const ratio = passed / total;
        barEl.style.transform = `scaleX(${ratio})`;
        setReadPct(Math.round(ratio * 100));
      }

      if (headings.length > 0) {
        if (window.scrollY < 140) {
          setActiveId('__top__');
        } else {
          const threshold = 136;
          let current = headings[0].id;
          for (const item of headings) {
            const node = document.getElementById(item.id);
            if (!node) continue;
            if (node.getBoundingClientRect().top <= threshold) {
              current = item.id;
            } else {
              break;
            }
          }
          setActiveId(current);
        }
      }
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    updateOnScroll();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [headings]);

  const scrollToTop = () => {
    setActiveId('__top__');
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const scrollToHeading = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    setActiveId(id);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const formattedDate = post.date ? formatDate(post.date) : '';
  const cleanReadTime = post.readTime?.trim() || '';
  const metaParts: Array<{ key: string; node: React.ReactNode }> = [];
  if (post.author?.trim()) {
    metaParts.push({
      key: 'author',
      node: post.authorLink ? (
        <a
          href={post.authorLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
        >
          {post.author.trim()}
        </a>
      ) : (
        <span className="text-[var(--ink-70)]">{post.author.trim()}</span>
      ),
    });
  }
  if (formattedDate) {
    metaParts.push({
      key: 'date',
      node: <span className="tabular-nums">{formattedDate}</span>,
    });
  }
  if (cleanReadTime) {
    metaParts.push({
      key: 'readTime',
      node: <span>{cleanReadTime}</span>,
    });
  }

  let h2Counter = 0;

  return (
    <div className="relative min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-6 sm:pt-8 pb-20">
      <WritingPageBackdrop />
      {/* Reading progress hairline pinned to the top of the viewport */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left bg-[var(--cyan)] shadow-[0_0_10px_#22D3EE]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <div
        className={`relative z-10 mx-auto px-5 sm:px-6 ${
          headings.length > 0
            ? 'max-w-[1160px] md:grid md:grid-cols-[minmax(0,1fr)_230px] lg:grid-cols-[minmax(0,740px)_270px] md:items-start md:justify-center md:gap-8 lg:gap-12 xl:gap-16'
            : 'max-w-[780px]'
        }`}
      >
        <article ref={articleRef} className="min-w-0">
          {/* Top back link */}
          <div className="mb-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-50)] hover:text-[var(--cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <span aria-hidden="true">←</span>
              <span>All writing</span>
            </Link>
          </div>

          {/* Article header */}
          <header className="pb-8 border-b border-[var(--line)]">
            <p className="dossier-mono-label text-[var(--cyan)]">
              {post.tags[0] || (category === 'farming' ? 'AgriTech' : 'Systems')}
            </p>

            <h1
              ref={titleRef}
              className={`dossier-display mt-3 leading-[1.12] font-semibold text-[var(--ink)] ${
                compactTitle
                  ? 'text-[28px] sm:text-[34px] lg:text-[36px]'
                  : 'text-[28px] sm:text-[38px] lg:text-[44px]'
              }`}
            >
              {post.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 dossier-mono-label text-[var(--ink-50)]">
              {metaParts.map((part, idx) => (
                <React.Fragment key={part.key}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  {part.node}
                </React.Fragment>
              ))}
            </div>

            <TagChips tags={post.tags} />

            {/* Compact mobile section jump drawer (< md) */}
            {headings.length > 0 && (
              <details className="mt-6 md:hidden holo-panel p-3.5">
                <summary className="cursor-pointer list-none flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                    Section Index ({headings.length})
                  </span>
                  <span className="text-[var(--ink-50)]">Jump ↓</span>
                </summary>
                <ol className="mt-3 space-y-1.5 border-t border-cyan-400/15 pt-3">
                  <li>
                    <button
                      type="button"
                      onClick={scrollToTop}
                      className={`w-full text-left py-1 text-[13px] transition-colors cursor-pointer ${
                        activeId === '__top__'
                          ? 'text-cyan-300 font-medium'
                          : 'text-[var(--ink-70)] hover:text-cyan-200'
                      }`}
                    >
                      ↑ Top · Overview
                    </button>
                  </li>
                  {headings.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => scrollToHeading(item.id)}
                        className={`w-full text-left py-1 text-[13px] transition-colors cursor-pointer ${
                          item.level === 3 ? 'pl-4 text-[12px]' : ''
                        } ${
                          activeId === item.id
                            ? 'text-cyan-300 font-medium'
                            : 'text-[var(--ink-70)] hover:text-cyan-200'
                        }`}
                      >
                        {item.text}
                      </button>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </header>

          {/* Body */}
          <div className="prose mt-10">{markdownBody}</div>

          {/* End-of-essay contact CTA */}
          <section
            aria-label="Contact Om Deshmukh"
            className="mt-14 border border-cyan-400/25 bg-cyan-400/[0.05] p-5 sm:p-6"
          >
            <p className="dossier-mono-label text-[var(--cyan)]">
              Working on something like this?
            </p>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[var(--ink-70)]">
              I build production agent systems and modernise enterprise
              Salesforce and AWS estates. If this essay maps to a problem you
              own, start with context — the problem or role, your timeline,
              and any useful links.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex items-center gap-2 border border-cyan-400/40 bg-cyan-400/[0.1] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-200 transition-colors hover:bg-cyan-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <span>Contact Om</span>
              <span aria-hidden="true">→</span>
            </Link>
          </section>

          {/* Related essays */}
          {relatedPosts.length > 0 && (
            <section aria-label="Related essays" className="mt-12">
              <p className="dossier-mono-label text-[var(--cyan)]">
                Keep reading
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {relatedPosts.map((related) => (
                  <Link
                    key={related.slug}
                    href={`/blog/${related.slug}`}
                    className="group block border border-[var(--line)] bg-[var(--surface)]/50 p-5 transition-colors hover:border-cyan-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
                  >
                    <p className="dossier-mono-label text-[var(--ink-50)]">
                      {related.tags[0] || 'Essay'}
                      {related.readTime ? ` · ${related.readTime}` : ''}
                    </p>
                    <h2 className="mt-2.5 text-[17px] font-medium leading-[1.35] text-[var(--ink)] transition-colors group-hover:text-cyan-200">
                      {related.title}
                    </h2>
                    {related.excerpt && (
                      <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--ink-70)] line-clamp-3">
                        {related.excerpt}
                      </p>
                    )}
                    <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                      Read essay <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Comments */}
          <Comments slug={post.slug} category={category} />

          {/* End back link */}
          <div className="mt-14 pt-8 border-t border-[var(--line)] flex items-center justify-between gap-4">
            <Link
              href="/blog"
              className="group inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-70)] hover:text-[var(--cyan)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
            >
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-200 group-hover:-translate-x-1"
              >
                ←
              </span>
              <span>Back to writing</span>
            </Link>

            <div className="flex items-center gap-4">
              {cleanReadTime && (
                <span className="dossier-mono-label text-[var(--ink-50)]">
                  {cleanReadTime}
                </span>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 border border-cyan-400/35 bg-cyan-400/[0.08] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300 hover:bg-cyan-400/20 transition-colors cursor-pointer"
              >
                <span>Back to top</span>
                <span aria-hidden="true">↑</span>
              </button>
            </div>
          </div>
        </article>

        {/* Right-Side Sticky Holographic Section Index (md+ / Desktop) */}
        {headings.length > 0 && (
          <aside
            aria-label="Section index"
            className="hidden md:block sticky top-24"
          >
            <div className="relative holo-panel p-4">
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

              <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-400/15 font-mono text-[9.5px] uppercase tracking-[0.18em]">
                <span className="inline-flex items-center gap-2 text-cyan-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
                  SECTION INDEX
                </span>
                <span className="tabular-nums text-[var(--ink-50)]">{readPct}%</span>
              </div>

              <nav className="mt-3 max-h-[calc(100vh-15rem)] overflow-y-auto pr-1 record-scroll">
                <ol className="space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={scrollToTop}
                      aria-current={activeId === '__top__' ? 'location' : undefined}
                      className={`group relative flex w-full items-start gap-2.5 border-l-2 py-1.5 pl-3 pr-1.5 text-left transition-all cursor-pointer ${
                        activeId === '__top__'
                          ? 'border-cyan-400 bg-cyan-400/[0.09] text-cyan-200'
                          : 'border-cyan-400/10 text-[var(--ink-70)] hover:border-cyan-400/45 hover:bg-cyan-400/[0.04] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 shrink-0 font-mono text-[9px] tabular-nums ${
                          activeId === '__top__' ? 'text-cyan-300' : 'text-[var(--ink-50)]'
                        }`}
                      >
                        00
                      </span>
                      <span
                        className={`leading-[1.35] text-[12.5px] ${
                          activeId === '__top__' ? 'font-medium' : ''
                        }`}
                      >
                        Overview · Top ↑
                      </span>
                    </button>
                  </li>
                  {headings.map((item) => {
                    const isActive = activeId === item.id;
                    const idxLabel =
                      item.level === 2
                        ? String(++h2Counter).padStart(2, '0')
                        : null;

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => scrollToHeading(item.id)}
                          aria-current={isActive ? 'location' : undefined}
                          className={`group relative flex w-full items-start gap-2.5 border-l-2 py-1.5 pl-3 pr-1.5 text-left transition-all cursor-pointer ${
                            item.level === 3 ? 'pl-5' : ''
                          } ${
                            isActive
                              ? 'border-cyan-400 bg-cyan-400/[0.09] text-cyan-200'
                              : 'border-cyan-400/10 text-[var(--ink-70)] hover:border-cyan-400/45 hover:bg-cyan-400/[0.04] hover:text-[var(--ink)]'
                          }`}
                        >
                          {idxLabel ? (
                            <span
                              className={`mt-0.5 shrink-0 font-mono text-[9px] tabular-nums ${
                                isActive ? 'text-cyan-300' : 'text-[var(--ink-50)]'
                              }`}
                            >
                              {idxLabel}
                            </span>
                          ) : (
                            <span
                              aria-hidden="true"
                              className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${
                                isActive ? 'bg-cyan-300' : 'bg-[var(--ink-50)]/60'
                              }`}
                            />
                          )}
                          <span
                            className={`leading-[1.35] ${
                              item.level === 2 ? 'text-[12.5px]' : 'text-[11.5px]'
                            } ${isActive ? 'font-medium' : ''}`}
                          >
                            {item.text}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div className="mt-3 pt-3 border-t border-cyan-400/15 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em]">
                <span className="text-[var(--ink-50)] tabular-nums">
                  {headings.length} sections
                </span>
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="inline-flex items-center gap-1 border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-1 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-400/20 transition-colors cursor-pointer"
                >
                  <span>Back to Top</span>
                  <span aria-hidden="true">↑</span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
