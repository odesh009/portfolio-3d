export default function BlogPostLoading() {
  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden bg-paper">
      {/* Ruled Paper Background */}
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

      <article className="container mx-auto px-6 max-w-4xl relative z-10">
        {/* Back Button Skeleton */}
        <div className="mb-8">
          <div className="h-10 w-32 bg-wall rounded-lg animate-pulse" />
        </div>

        {/* Article Header Skeleton */}
        <header className="mb-12 pb-8 border-b border-hairline">
          {/* Category Badge Skeleton */}
          <div className="h-6 w-24 bg-wall rounded-full mb-4 animate-pulse" />

          {/* Title Skeleton */}
          <div className="space-y-3 mb-6">
            <div className="h-10 w-full bg-wall rounded animate-pulse" />
            <div className="h-10 w-3/4 bg-wall rounded animate-pulse" />
          </div>

          {/* Meta Info Skeleton */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-wall rounded-full animate-pulse" />
              <div className="h-4 w-24 bg-wall rounded animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-wall rounded-full animate-pulse" />
              <div className="h-4 w-32 bg-wall rounded animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-wall rounded-full animate-pulse" />
              <div className="h-4 w-20 bg-wall rounded animate-pulse" />
            </div>
          </div>

          {/* Tags Skeleton */}
          <div className="flex flex-wrap gap-2 mt-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-6 w-20 bg-wall rounded-full animate-pulse" />
            ))}
          </div>
        </header>

        {/* Content Skeleton */}
        <div className="prose prose-lg max-w-none space-y-4">
          {/* Paragraphs */}
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-full bg-wall rounded animate-pulse" />
              <div className="h-4 w-full bg-wall rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-wall rounded animate-pulse" />
            </div>
          ))}

          {/* Heading Skeleton */}
          <div className="h-8 w-2/3 bg-wall rounded mt-8 mb-4 animate-pulse" />

          {/* More Paragraphs */}
          {[1, 2, 3].map((i) => (
            <div key={`p2-${i}`} className="space-y-2">
              <div className="h-4 w-full bg-wall rounded animate-pulse" />
              <div className="h-4 w-full bg-wall rounded animate-pulse" />
              <div className="h-4 w-4/5 bg-wall rounded animate-pulse" />
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        <div className="flex items-center justify-center mt-16">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-card border border-hairline shadow-[0_2px_8px_rgba(20,22,26,0.05)]">
            <div className="w-5 h-5 border-2 border-copper border-t-transparent rounded-full animate-spin" />
            <span className="text-muted font-medium" style={{ fontFamily: 'Georgia, serif' }}>
              Loading article...
            </span>
          </div>
        </div>

        {/* Decorative footer element */}
        <div className="flex items-center justify-center gap-4 mt-16">
          <div className="w-24 h-px bg-hairline" />
          <span className="text-muted text-lg">❦</span>
          <div className="w-24 h-px bg-hairline" />
        </div>
      </article>
    </div>
  );
}
