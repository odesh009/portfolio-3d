export default function BlogPostLoading() {
  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden" style={{ backgroundColor: '#f5f0e6' }}>
      {/* Old Paper Book Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #f5f0e6 0%, #ebe4d4 25%, #f2ead8 50%, #e8dfc8 75%, #f0e8d8 100%)',
          }}
        />
        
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

        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 40%, rgba(139, 115, 85, 0.08) 100%)',
          }}
        />
      </div>

      <article className="container mx-auto px-6 max-w-4xl relative z-10">
        {/* Back Button Skeleton */}
        <div className="mb-8">
          <div className="h-10 w-32 bg-stone-600/10 rounded-lg animate-pulse" />
        </div>

        {/* Article Header Skeleton */}
        <header className="mb-12 pb-8 border-b-2 border-amber-800/20">
          {/* Category Badge Skeleton */}
          <div className="h-6 w-24 bg-stone-200 rounded-full mb-4 animate-pulse" />
          
          {/* Title Skeleton */}
          <div className="space-y-3 mb-6">
            <div className="h-10 w-full bg-stone-200 rounded animate-pulse" />
            <div className="h-10 w-3/4 bg-stone-200 rounded animate-pulse" />
          </div>

          {/* Meta Info Skeleton */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-stone-200 rounded-full animate-pulse" />
              <div className="h-4 w-24 bg-stone-200 rounded animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-stone-200 rounded-full animate-pulse" />
              <div className="h-4 w-32 bg-stone-200 rounded animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-stone-200 rounded-full animate-pulse" />
              <div className="h-4 w-20 bg-stone-200 rounded animate-pulse" />
            </div>
          </div>

          {/* Tags Skeleton */}
          <div className="flex flex-wrap gap-2 mt-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-6 w-20 bg-stone-200 rounded-full animate-pulse" />
            ))}
          </div>
        </header>

        {/* Content Skeleton */}
        <div className="prose prose-lg max-w-none space-y-4">
          {/* Paragraphs */}
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-full bg-stone-200 rounded animate-pulse" />
              <div className="h-4 w-full bg-stone-200 rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-stone-200 rounded animate-pulse" />
            </div>
          ))}

          {/* Heading Skeleton */}
          <div className="h-8 w-2/3 bg-stone-200 rounded mt-8 mb-4 animate-pulse" />
          
          {/* More Paragraphs */}
          {[1, 2, 3].map((i) => (
            <div key={`p2-${i}`} className="space-y-2">
              <div className="h-4 w-full bg-stone-200 rounded animate-pulse" />
              <div className="h-4 w-full bg-stone-200 rounded animate-pulse" />
              <div className="h-4 w-4/5 bg-stone-200 rounded animate-pulse" />
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        <div className="flex items-center justify-center mt-16">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full border border-amber-800/20 shadow-sm"
            style={{ backgroundColor: 'rgba(255, 253, 248, 0.95)' }}
          >
            <div className="w-5 h-5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin" />
            <span className="text-stone-600 font-medium" style={{ fontFamily: 'Georgia, serif' }}>
              Loading article...
            </span>
          </div>
        </div>

        {/* Decorative footer element */}
        <div className="flex items-center justify-center gap-4 mt-16">
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-700/40 to-transparent" />
          <span className="text-amber-800/50 text-lg">❦</span>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-700/40 to-transparent" />
        </div>
      </article>
    </div>
  );
}
