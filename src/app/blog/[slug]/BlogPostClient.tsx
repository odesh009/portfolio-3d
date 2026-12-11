'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from '@/components/Blog/CodeBlock';
import Comments from '@/components/Blog/Comments';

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
  return parsed
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .toUpperCase();
}

export default function BlogPostClient({ post, category }: BlogPostClientProps) {
  const articleRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      {/* Reading progress hairline below sticky header */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 h-[2px] z-40 pointer-events-none bg-[var(--line)]"
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left bg-[var(--copper)]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <article ref={articleRef} className="max-w-[68ch] mx-auto px-5 sm:px-6">
        {/* Top back link */}
        <div className="mb-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-50)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
          >
            <span aria-hidden="true">←</span>
            <span>All writing</span>
          </Link>
        </div>

        {/* Header */}
        <header className="pb-8 border-b border-[var(--line)]">
          <p className="dossier-mono-label text-[var(--copper)]">
            {post.tags[0] || (category === 'farming' ? 'AgriTech' : 'Systems')}
          </p>

          <h1 className="dossier-display mt-4 text-[32px] sm:text-[42px] lg:text-[48px] leading-[1.08] font-semibold text-[var(--ink)]">
            {post.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-3 dossier-mono-label text-[var(--ink-50)]">
            {post.authorLink ? (
              <a
                href={post.authorLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors"
              >
                {post.author}
              </a>
            ) : (
              <span className="text-[var(--ink-70)]">{post.author}</span>
            )}
            <span>·</span>
            <span className="tabular-nums">{formatDate(post.date)}</span>
            {post.readTime && (
              <>
                <span>·</span>
                <span>{post.readTime}</span>
              </>
            )}
          </div>

          {post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 border border-[var(--line)] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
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
            className="group inline-flex items-center gap-2 dossier-mono-label text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
          >
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:-translate-x-1"
            >
              ←
            </span>
            <span>Back to all writing</span>
          </Link>

          <span className="dossier-mono-label text-[var(--ink-50)]">
            {post.readTime || ''}
          </span>
        </div>
      </article>
    </div>
  );
}
