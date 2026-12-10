export default function BlogLoading() {
  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden" style={{ backgroundColor: '#f5f0e6' }}>
      {/* Old Paper Book Background - same as BlogClient */}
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

      <div className="container mx-auto px-6 relative z-10">
        {/* Header Skeleton */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-amber-700/50 to-transparent" />
            <div className="h-4 w-24 bg-amber-800/20 rounded animate-pulse" />
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-amber-700/50 to-transparent" />
          </div>

          <div className="h-12 w-72 bg-amber-800/10 rounded-lg mx-auto mb-4 animate-pulse" />
          <div className="h-6 w-96 bg-stone-600/10 rounded-lg mx-auto animate-pulse" />
        </div>

        {/* Blog Posts Skeleton */}
        <div className="max-w-4xl mx-auto space-y-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-lg p-8 border-l-4 border-slate-300"
              style={{
                backgroundColor: 'rgba(255, 253, 248, 0.95)',
                boxShadow: '0 2px 8px rgba(139, 115, 85, 0.1)',
              }}
            >
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1">
                  {/* Category & Date Skeleton */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="h-6 w-24 bg-slate-200 rounded-full animate-pulse" />
                    <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
                  </div>

                  {/* Title Skeleton */}
                  <div className="h-7 w-3/4 bg-slate-200 rounded mb-2 animate-pulse" />

                  {/* Excerpt Skeleton */}
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                    <div className="h-4 w-5/6 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>

                {/* Read Time Skeleton */}
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-slate-200 rounded-full animate-pulse" />
                  <div className="h-4 w-16 bg-slate-200 rounded animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Loading Indicator */}
        <div className="flex items-center justify-center mt-12">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full border border-amber-800/20 shadow-sm"
            style={{ backgroundColor: 'rgba(255, 253, 248, 0.95)' }}
          >
            <div className="w-5 h-5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin" />
            <span className="text-stone-600 font-medium" style={{ fontFamily: 'Georgia, serif' }}>
              Loading journal entries...
            </span>
          </div>
        </div>

        {/* Decorative footer element */}
        <div className="flex items-center justify-center gap-4 mt-16">
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-700/40 to-transparent" />
          <span className="text-amber-800/50 text-lg">❦</span>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-amber-700/40 to-transparent" />
        </div>
      </div>
    </div>
  );
}
