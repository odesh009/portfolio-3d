'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from '@/components/Blog/CodeBlock';
import Comments from '@/components/Blog/Comments';

const ArticleArtifact3D = dynamic(
  () => import('@/components/Blog/ArticleArtifact3D'),
  { ssr: false }
);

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

interface BlogPostClientProps {
  post: BlogPost;
  category: 'tech' | 'farming';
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
      {/* Hidden single-row measurement strip so widths are known without wrapping */}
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
            className="px-2.5 py-1 bg-[var(--surface-2)] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors whitespace-nowrap shrink-0"
          >
            {tag}
          </span>
        ))}
        {overflowCount > 0 && (
          <span className="px-2.5 py-1 bg-[var(--surface-2)] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)] whitespace-nowrap shrink-0 tabular-nums">
            +{overflowCount}
          </span>
        )}
      </div>
    </div>
  );
}

export default function BlogPostClient({ post, category }: BlogPostClientProps) {
  const articleRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const compactTitle = post.title.length > 68;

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

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const articleEl = articleRef.current;
      const barEl = progressRef.current;
      if (!articleEl || !barEl) return;

      const rect = articleEl.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const total = Math.max(1, articleEl.offsetHeight - viewportH * 0.5);
      const passed = Math.min(total, Math.max(0, 88 - rect.top));
      const ratio = passed / total;

      scrollProgressRef.current = ratio;
      barEl.style.transform = `scaleX(${ratio})`;
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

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

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      {/* Reading progress hairline pinned to the top of the viewport */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left bg-[var(--copper)]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <article ref={articleRef} className="max-w-[780px] mx-auto px-5 sm:px-6">
        {/* Top back link */}
        <div className="mb-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-50)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span aria-hidden="true">←</span>
            <span>All writing</span>
          </Link>
        </div>

        {/* Header with interactive 3D companion artifact */}
        <header className="pb-8 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="dossier-mono-label text-[var(--copper)]">
              {post.tags[0] || (category === 'farming' ? 'AgriTech' : 'Systems')}
            </p>

            <h1
              ref={titleRef}
              className={`dossier-display mt-4 leading-[1.12] font-semibold text-[var(--ink)] ${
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
          </div>

          <ArticleArtifact3D
            category={category}
            scrollProgressRef={scrollProgressRef}
          />
        </header>

        {/* Body */}
        <div className="prose mt-10">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ node, children, ...props }) => {
                const hasImg = node?.children?.some(
                  (child) =>
                    child.type === 'element' && child.tagName === 'img'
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
        </div>

        {/* Comments */}
        <Comments slug={post.slug} category={category} />

        {/* End back link in mono */}
        <div className="mt-14 pt-8 border-t border-[var(--line)] flex items-center justify-between gap-4">
          <Link
            href="/blog"
            className="group inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:-translate-x-1"
            >
              ←
            </span>
            <span>Back to writing</span>
          </Link>

          {cleanReadTime && (
            <span className="dossier-mono-label text-[var(--ink-50)]">
              {cleanReadTime}
            </span>
          )}
        </div>
      </article>
    </div>
  );
}
