'use client';

import { motion } from 'framer-motion';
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

export default function BlogPostClient({ post, category }: BlogPostClientProps) {
  const isTech = category === 'tech';

  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden bg-paper">
      {/* Subtle Ruled Paper Background */}
      <div className="fixed inset-0 pointer-events-none">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <g stroke="var(--hairline)" strokeWidth="0.75" opacity="0.7">
            {[...Array(30)].map((_, i) => (
              <line key={i} x1="100" y1={150 + i * 32} x2="1820" y2={150 + i * 32} />
            ))}
          </g>

          <line x1="150" y1="0" x2="150" y2="1080" stroke="var(--copper-soft)" strokeWidth="1" opacity="0.6" />
        </svg>
      </div>

      <article className="container mx-auto px-6 relative z-10 max-w-4xl font-sans">
        {/* Back button */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 mb-8 font-medium transition-colors font-sans text-muted hover:text-copper"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Journal
          </Link>
        </motion.div>

        {/* Header */}
        <header className="mb-12">
          {/* Category badge */}
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6 font-sans bg-wall text-ink border border-hairline">
            {isTech ? '💻 Technology' : '🌾 Farming'}
          </span>

          <h1 className="text-4xl lg:text-5xl font-bold mb-6 leading-tight text-ink font-sans">
            {post.title}
          </h1>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted font-sans">
            <span className="flex items-center gap-2">
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-hairline bg-ink flex items-center justify-center">
                <span className="text-paper text-xs font-bold font-sans">
                  {post.author.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              {post.authorLink ? (
                <a
                  href={post.authorLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline hover:text-copper transition-colors"
                >
                  {post.author}
                </a>
              ) : (
                <span>{post.author}</span>
              )}
            </span>
            <span>•</span>
            <span>{post.date}</span>
            <span>•</span>
            <span>{post.readTime}</span>
          </div>

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4 font-sans">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-xs font-medium font-sans bg-wall text-graphite border border-hairline"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Content */}
        <div className="prose prose-lg max-w-none font-sans">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ node: _node, ...props }: any) => <h1 className="text-4xl font-bold mb-4 mt-8 text-ink font-sans" {...props} />,
              h2: ({ node: _node, ...props }: any) => <h2 className="text-3xl font-bold mb-3 mt-8 text-ink font-sans" {...props} />,
              h3: ({ node: _node, ...props }: any) => <h3 className="text-2xl font-bold mb-2 mt-6 text-ink font-sans" {...props} />,
              strong: ({ node: _node, ...props }: any) => <strong className="font-semibold text-ink font-sans" {...props} />,
              pre: ({ children }: any) => <>{children}</>,
              code({ node: _node, inline, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                const language = match ? match[1] : 'text';

                return !inline ? (
                  <CodeBlock
                    language={language}
                    value={String(children).replace(/\n$/, '')}
                    {...props}
                  />
                ) : (
                  <code className={`${className || ''} px-1.5 py-0.5 rounded-md bg-wall text-ink font-semibold font-mono text-sm border border-hairline`} {...props}>
                    {children}
                  </code>
                );
              },
              img: ({ node: _node, alt, src, ...props }: any) => (
                <figure className="my-8">
                  <img
                    src={src}
                    alt={alt || ''}
                    className="w-full rounded-lg shadow-[0_2px_8px_rgba(20,22,26,0.06)] border border-hairline"
                    {...props}
                  />
                  {alt && (
                    <figcaption className="text-center text-sm text-muted mt-3 italic font-sans">
                      {alt}
                    </figcaption>
                  )}
                </figure>
              ),
              p: ({ node: _node, ...props }: any) => <p className="mb-4 leading-relaxed font-sans" {...props} />,
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>

        {/* Footer decoration */}
        <motion.div
          className="flex items-center justify-center gap-4 mt-16 pt-8 border-t border-hairline"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <div className="w-24 h-px bg-hairline" />
          <span className="text-muted">
            {isTech ? '⚡' : '🌿'}
          </span>
          <div className="w-24 h-px bg-hairline" />
        </motion.div>

        {/* Comments Section */}
        <Comments slug={post.slug} category={category} />

        {/* Back to blog */}
        <motion.div
          className="text-center mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-colors font-sans bg-ink text-paper hover:bg-copper"
          >
            ← View All Posts
          </Link>
        </motion.div>
      </article>
    </div>
  );
}
