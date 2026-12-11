export default function BlogLoading() {
  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden bg-paper">
      {/* Ruled Paper Background - same as BlogClient */}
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

      <div className="container mx-auto px-6 relative z-10">
        {/* Header Skeleton */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-16 h-px bg-hairline" />
            <div className="h-4 w-24 bg-wall rounded animate-pulse" />
            <div className="w-16 h-px bg-hairline" />
          </div>

          <div className="h-12 w-72 bg-wall rounded-lg mx-auto mb-4 animate-pulse" />
          <div className="h-6 w-96 bg-wall rounded-lg mx-auto animate-pulse" />
        </div>

        {/* Blog Posts Skeleton */}
        <div className="max-w-4xl mx-auto space-y-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-lg p-8 bg-card border border-hairline shadow-[0_2px_8px_rgba(20,22,26,0.05)]"
            >
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1">
                  {/* Category & Date Skeleton */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="h-6 w-24 bg-wall rounded-full animate-pulse" />
                    <div className="h-4 w-32 bg-wall rounded animate-pulse" />
                  </div>

                  {/* Title Skeleton */}
                  <div className="h-7 w-3/4 bg-wall rounded mb-2 animate-pulse" />

                  {/* Excerpt Skeleton */}
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-wall rounded animate-pulse" />
                    <div className="h-4 w-5/6 bg-wall rounded animate-pulse" />
                  </div>
                </div>

                {/* Read Time Skeleton */}
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-wall rounded-full animate-pulse" />
                  <div className="h-4 w-16 bg-wall rounded animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        <div className="flex items-center justify-center mt-12">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-card border border-hairline shadow-[0_2px_8px_rgba(20,22,26,0.05)]">
            <div className="w-5 h-5 border-2 border-copper border-t-transparent rounded-full animate-spin" />
            <span className="text-muted font-medium" style={{ fontFamily: 'Georgia, serif' }}>
              Loading journal entries...
            </span>
          </div>
        </div>

        {/* Decorative footer element */}
        <div className="flex items-center justify-center gap-4 mt-16">
          <div className="w-24 h-px bg-hairline" />
          <span className="text-muted text-lg">❦</span>
          <div className="w-24 h-px bg-hairline" />
        </div>
      </div>
    </div>
  );
}
