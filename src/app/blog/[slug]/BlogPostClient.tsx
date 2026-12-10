'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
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
    <div 
      className="min-h-screen pt-24 pb-16 relative overflow-hidden"
      style={{ backgroundColor: '#f5f0e6' }}
    >
      {/* Background - Matches Main Blog Page + Watermarks */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Same Base Gradient as Main Page */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #f5f0e6 0%, #ebe4d4 25%, #f2ead8 50%, #e8dfc8 75%, #f0e8d8 100%)',
          }}
        />
        
        {/* Same SVG Elements as Main Page (Ellipses + Lines) */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="150" cy="200" rx="80" ry="60" fill="#d4c4a8" opacity="0.15" />
          <ellipse cx="1750" cy="850" rx="100" ry="70" fill="#c9b896" opacity="0.12" />
          
          <g stroke="#c9b896" strokeWidth="0.5" opacity="0.4">
            {[...Array(30)].map((_, i) => (
              <line key={i} x1="100" y1={150 + i * 32} x2="1820" y2={150 + i * 32} />
            ))}
          </g>
          
          <line x1="150" y1="0" x2="150" y2="1080" stroke="#d4a373" strokeWidth="1" opacity="0.3" />
        </svg>

        {/* Same Radial Vignette as Main Page */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 40%, rgba(139, 115, 85, 0.08) 100%)',
          }}
        />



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
            className={`inline-flex items-center gap-2 mb-8 font-medium transition-colors font-sans ${
              isTech ? 'text-tech-blue-600 hover:text-tech-blue-800' : 'text-emerald-700 hover:text-emerald-900'
            }`}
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
          <span
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6 font-sans ${
              isTech
                ? 'bg-tech-blue-100 text-tech-blue-700 border border-tech-blue-200'
                : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
            }`}
          >
            {isTech ? '💻 Technology' : '🌾 Farming'}
          </span>

          <h1 
            className="text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-900 font-sans"
          >
            {post.title}
          </h1>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 font-sans">
            <span className="flex items-center gap-2">
              <div className={`relative w-8 h-8 rounded-full overflow-hidden border border-slate-200 flex items-center justify-center ${
                isTech ? 'bg-tech-blue-500' : 'bg-emerald-500'
              }`}>
                <span className="text-white text-xs font-bold font-sans">
                  {post.author.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              {post.authorLink ? (
                <a 
                  href={post.authorLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className={`hover:underline transition-colors ${
                    isTech ? 'hover:text-tech-blue-700' : 'hover:text-emerald-700'
                  }`}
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
                  className={`px-3 py-1 rounded-full text-xs font-medium font-sans ${
                    isTech
                      ? 'bg-tech-blue-50 text-tech-blue-600 border border-tech-blue-200'
                      : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Content */}
        <div className={`prose prose-lg max-w-none font-sans
            prose-slate
            prose-headings:font-bold prose-headings:text-slate-900 prose-headings:font-sans
            prose-a:font-medium
            ${isTech ? 'prose-a:text-tech-blue-600' : 'prose-a:text-emerald-700'}
            prose-pre:bg-transparent prose-pre:p-0
            prose-h1:text-4xl prose-h1:mb-4 prose-h1:mt-8
            prose-h2:text-3xl prose-h2:mb-3 prose-h2:mt-8
            prose-h3:text-2xl prose-h3:mb-2 prose-h3:mt-6
            prose-p:mb-4 prose-p:leading-relaxed
            prose-ul:my-4 prose-ul:list-disc prose-ul:pl-6
            prose-ol:my-4 prose-ol:list-decimal prose-ol:pl-6
            prose-li:mb-2
            prose-strong:font-semibold prose-strong:text-slate-900
            prose-blockquote:border-l-4 prose-blockquote:border-slate-300 prose-blockquote:pl-4 prose-blockquote:italic
            prose-img:rounded-lg prose-img:shadow-md
          `}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ node, ...props }: any) => <h1 className="text-4xl font-bold mb-4 mt-8 text-slate-900 font-sans" {...props} />,
              h2: ({ node, ...props }: any) => <h2 className="text-3xl font-bold mb-3 mt-8 text-slate-900 font-sans" {...props} />,
              h3: ({ node, ...props }: any) => <h3 className="text-2xl font-bold mb-2 mt-6 text-slate-900 font-sans" {...props} />,
              strong: ({ node, ...props }: any) => <strong className="font-semibold text-slate-900 font-sans" {...props} />,
              pre: ({ children }: any) => <>{children}</>,
              code({ node, inline, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                const language = match ? match[1] : 'text';
                
                return !inline ? (
                  <CodeBlock
                    language={language}
                    value={String(children).replace(/\n$/, '')}
                    {...props}
                  />
                ) : (
                  <code className={`${className} px-1.5 py-0.5 rounded-md bg-slate-100/80 text-slate-800 font-semibold font-mono text-sm border border-slate-200/60`} {...props}>
                    {children}
                  </code>
                );
              },
              img: ({ node, alt, src, ...props }: any) => (
                <figure className="my-8">
                  <img 
                    src={src} 
                    alt={alt || ''}
                    className="w-full rounded-lg shadow-md border border-slate-200/60"
                    {...props}
                  />
                  {alt && (
                    <figcaption className="text-center text-sm text-slate-600 mt-3 italic font-sans">
                      {alt}
                    </figcaption>
                  )}
                </figure>
              ),
              p: ({ node, ...props }: any) => <p className="mb-4 leading-relaxed font-sans" {...props} />,
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>

        {/* Footer decoration */}
        <motion.div
          className="flex items-center justify-center gap-4 mt-16 pt-8 border-t border-slate-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <div className={`w-24 h-px bg-gradient-to-r from-transparent ${
            isTech ? 'via-tech-blue-400/40' : 'via-emerald-600/40'
          } to-transparent`} />
          <span className={isTech ? 'text-tech-blue-400/50' : 'text-stone-400/50'}>
            {isTech ? '⚡' : '🌿'}
          </span>
          <div className={`w-24 h-px bg-gradient-to-r from-transparent ${
            isTech ? 'via-tech-blue-400/40' : 'via-emerald-600/40'
          } to-transparent`} />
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
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all font-sans ${
              isTech 
                ? 'bg-tech-blue-500 text-white hover:bg-tech-blue-600' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            ← View All Posts
          </Link>
        </motion.div>
      </article>
    </div>
  );
}
