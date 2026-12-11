export default function ProjectsLoading() {
  return (
    <div className="min-h-screen pt-24 pb-16 bg-paper relative overflow-hidden">
      {/* Background - same as ProjectsClient */}
      <div className="fixed inset-0 pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="projects-grid-loading" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="var(--hairline)" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#projects-grid-loading)" opacity="0.65" />

          <g stroke="var(--muted)" strokeWidth="1.25" fill="none" opacity="0.14">
            <path d="M0 150 H120 V280 H60 V400" />
            <circle cx="120" cy="150" r="5" fill="var(--muted)" />
          </g>
        </svg>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Header Skeleton */}
        <div className="text-center mb-16">
          <div className="h-12 w-64 bg-wall rounded-lg mx-auto mb-4 animate-pulse" />
          <div className="h-6 w-96 bg-wall rounded-lg mx-auto animate-pulse" />
        </div>

        {/* Category Filter Skeleton */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 w-24 bg-wall rounded-full animate-pulse" />
          ))}
        </div>

        {/* Projects Grid Skeleton */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-card rounded-2xl p-6 border border-hairline"
            >
              {/* Category Badge Skeleton */}
              <div className="h-6 w-20 bg-wall rounded-full mb-4 animate-pulse" />

              {/* Title Skeleton */}
              <div className="h-7 w-3/4 bg-wall rounded mb-2 animate-pulse" />

              {/* Description Skeleton */}
              <div className="space-y-2 mb-4">
                <div className="h-4 w-full bg-wall rounded animate-pulse" />
                <div className="h-4 w-5/6 bg-wall rounded animate-pulse" />
              </div>

              {/* Technologies Skeleton */}
              <div className="flex flex-wrap gap-2 mb-4">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="h-6 w-16 bg-wall rounded animate-pulse" />
                ))}
              </div>

              {/* Links Skeleton */}
              <div className="flex gap-2 mt-4 pt-4 border-t border-hairline">
                <div className="flex-1 h-9 bg-wall rounded-lg animate-pulse" />
                <div className="flex-1 h-9 bg-wall rounded-lg animate-pulse" />
              </div>
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        <div className="flex items-center justify-center mt-12">
          <div className="flex items-center gap-3 px-6 py-3 bg-card rounded-full border border-hairline shadow-[0_2px_8px_rgba(20,22,26,0.05)]">
            <div className="w-5 h-5 border-2 border-copper border-t-transparent rounded-full animate-spin" />
            <span className="text-muted font-medium">Loading projects...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
