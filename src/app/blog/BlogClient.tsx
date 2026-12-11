'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useState } from 'react';

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  tags: string[];
  readTime: string;
  category: 'tech' | 'farming';
  publishedAt: string;
  id: string;
}

interface BlogClientProps {
  blogPosts: BlogPost[];
}

export default function BlogClient({ blogPosts }: BlogClientProps) {
  const [filter, setFilter] = useState<'all' | 'tech' | 'farming'>('all');

  const filteredPosts = blogPosts.filter(post => 
    filter === 'all' || post.category === filter
  );

  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden bg-stone-50">
      {/* Old Paper Book Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--copper-soft) 20%, transparent) 0%, transparent 50%, color-mix(in srgb, var(--copper-soft) 15%, transparent) 100%)',
          }}
        />
        
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="150" cy="200" rx="80" ry="60" fill="var(--copper-soft)" opacity="0.15" />
          <ellipse cx="1750" cy="850" rx="100" ry="70" fill="var(--muted)" opacity="0.12" />
          
          <g stroke="var(--hairline)" strokeWidth="0.5" opacity="0.4">
            {[...Array(30)].map((_, i) => (
              <line key={i} x1="100" y1={150 + i * 32} x2="1820" y2={150 + i * 32} />
            ))}
          </g>
          
          <line x1="150" y1="0" x2="150" y2="1080" stroke="var(--copper)" strokeWidth="1" opacity="0.3" />
        </svg>

        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 40%, color-mix(in srgb, var(--copper-soft) 20%, transparent) 100%)',
          }}
        />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div 
            className="flex items-center justify-center gap-4 mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-[var(--copper)]/50 to-transparent" />
            <span className="text-[var(--copper)]/60 text-sm tracking-widest uppercase">Chronicles</span>
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-[var(--copper)]/50 to-transparent" />
          </motion.div>

          <h1 className="text-4xl lg:text-5xl font-bold mb-4" style={{ fontFamily: 'Georgia, serif' }}>
            <span className="text-[var(--copper)]">Insights</span>
          </h1>
          <p className="text-xl text-stone-600 max-w-2xl mx-auto italic mb-10" style={{ fontFamily: 'Georgia, serif' }}>
            Thoughts on technology, cloud architecture, and the future of farming
          </p>

          {/* Filter Buttons */}
          <div className="flex justify-center flex-wrap gap-4">
            {[
              { id: 'all', label: 'All Stories' },
              { id: 'farming', label: 'Farming & Nature' },
              { id: 'tech', label: 'Technology & Cloud' }
            ].map((category) => (
              <button
                key={category.id}
                onClick={() => setFilter(category.id as any)}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 transform ${
                  filter === category.id 
                    ? 'bg-[var(--copper)] text-white shadow-lg scale-105' 
                    : 'bg-white/80 text-stone-600 hover:bg-white hover:text-[var(--copper)] border border-stone-200'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Blog Posts */}
        <div className="max-w-4xl mx-auto space-y-8">
          {filteredPosts.map((post, index) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="block">
              <motion.article
                layout
                className={`group relative rounded-lg p-8 cursor-pointer overflow-hidden ${
                  post.category === 'tech' 
                    ? 'border-l-4 border-[var(--hairline)] hover:border-[var(--copper)]' 
                    : 'border-l-4 border-[var(--copper)]/50 hover:border-[var(--copper)]'
                }`}
                style={{
                  backgroundColor: 'rgba(255, 253, 248, 0.95)',
                  boxShadow: '0 2px 8px rgba(139, 115, 85, 0.1)',
                }}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                whileHover={{ x: 10, boxShadow: '0 4px 20px rgba(139, 115, 85, 0.15)', transition: { duration: 0.2 } }}
              >
              {/* Category-specific decorative background */}
              {post.category === 'tech' ? (
                // Circuit pattern for tech posts
                <div className="absolute top-0 right-0 w-32 h-32 opacity-[0.06] pointer-events-none">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <g stroke="var(--hairline)" strokeWidth="1" fill="none">
                      <path d="M80 10 H60 V30 H40 V10" />
                      <path d="M90 40 H70 V60" />
                      <circle cx="60" cy="10" r="3" fill="var(--copper)" />
                      <circle cx="40" cy="30" r="3" fill="var(--copper)" />
                      <circle cx="70" cy="60" r="3" fill="var(--copper)" />
                      <rect x="75" y="25" width="15" height="10" rx="2" />
                    </g>
                    <text x="85" y="80" fontSize="20" fill="var(--muted)" fontFamily="monospace" opacity="0.5">{'{ }'}</text>
                  </svg>
                </div>
              ) : (
                // Leaf/organic pattern for farming posts
                <div className="absolute top-0 right-0 w-32 h-32 opacity-[0.08] pointer-events-none">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <g stroke="var(--copper)" strokeWidth="1.5" fill="none">
                      <path d="M70 20 Q85 35 70 50 Q55 35 70 20" />
                      <path d="M70 20 L70 50" strokeWidth="1" />
                      <path d="M85 50 Q95 65 85 80 Q75 65 85 50" />
                      <path d="M85 50 L85 80" strokeWidth="1" />
                    </g>
                    <g stroke="var(--muted)" strokeWidth="1" fill="none" opacity="0.6">
                      <ellipse cx="50" cy="85" rx="4" ry="10" />
                      <ellipse cx="45" cy="90" rx="3" ry="8" />
                      <ellipse cx="55" cy="90" rx="3" ry="8" />
                      <line x1="50" y1="95" x2="50" y2="100" strokeWidth="1.5" />
                    </g>
                  </svg>
                </div>
              )}

              <div className="flex flex-col md:flex-row md:items-center gap-4 relative z-10">
                <div className="flex-1">
                  {/* Category & Date */}
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${
                        post.category === 'tech'
                          ? 'bg-stone-100 text-stone-700 border border-[var(--hairline)]'
                          : 'bg-[var(--copper-soft)] text-[var(--copper)] border border-[var(--copper)]/30'
                      }`}
                    >
                      {post.category === 'tech' ? (
                        <>
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18" />
                          </svg>
                          Technology
                        </>
                      ) : (
                        <>
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 2L12 6M12 22L12 18M4.93 4.93L7.76 7.76M19.07 19.07L16.24 16.24M2 12L6 12M22 12L18 12M4.93 19.07L7.76 16.24M19.07 4.93L16.24 7.76" />
                          </svg>
                          Farming
                        </>
                      )}
                    </span>
                    <span className="text-sm text-stone-500">{post.publishedAt}</span>
                  </div>

                  <h2 
                    className={`text-xl font-semibold mb-2 transition-colors ${
                      post.category === 'tech'
                        ? 'text-stone-800 group-hover:text-[var(--copper)]'
                        : 'text-stone-800 group-hover:text-[var(--copper)]'
                    }`}
                  >
                    {post.title}
                  </h2>

                  <p className="text-stone-600">{post.excerpt}</p>
                </div>

                <div className={`flex items-center gap-2 ${
                  post.category === 'tech' ? 'text-stone-400' : 'text-[var(--copper)]/70'
                }`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm text-stone-500">{post.readTime}</span>
                </div>
              </div>
            </motion.article>
            </Link>
          ))}
        </div>

        {/* Decorative footer element */}
        <motion.div
          className="flex items-center justify-center gap-4 mt-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-[var(--copper)]/40 to-transparent" />
          <span className="text-[var(--copper)]/50 text-lg">❦</span>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-[var(--copper)]/40 to-transparent" />
        </motion.div>
      </div>
    </div>
  );
}
